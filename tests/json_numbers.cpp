// PC-only regression for the scan_number/endptr failure shown by the PS5.
#include "../native/catalog_merge.hpp"
#include "../native/persistent_store.hpp"
#include <atomic>
#include <bit>
#include <cassert>
#include <cmath>
#include <cstdint>
#include <iostream>
#include <limits>
#include <locale.h>
#include <thread>
#include <vector>
using J=trofy::CatalogJson;
static std::atomic<unsigned> broken_calls{0};
extern "C" double __wrap_strtod(const char*,char**) {
    // Model the observed behavior: the imported conversion does not advance endptr.
    ++broken_calls;return 0.0;
}
static char comma[]=",",empty[]="";
static lconv comma_locale=[] {lconv value{};value.decimal_point=comma;value.thousands_sep=empty;return value;}();
extern "C" lconv* __wrap_localeconv(void) {return &comma_locale;}
double number(const char* text) {auto value=J::parse(text,nullptr,false);assert(value.is_number());return value.get<double>();}
int main(int argc,char**) {
    if(argc>1) { (void)number("0.5");return 0; }
    assert(number("0.5")==.5&&number("-2.75")==-2.75&&number("1.25e2")==125);
    assert(std::signbit(number("-0.0")));
    assert(number("5e-324")==std::numeric_limits<double>::denorm_min());
    assert(number("1.7976931348623157e308")==std::numeric_limits<double>::max());
    assert(number("18446744073709551616")==18446744073709551616.0);
    assert(J::parse("1e309",nullptr,false).is_discarded());
    assert(J::parse("1.2.3",nullptr,false).is_discarded());
    assert(J::parse("[1,25]",nullptr,false).size()==2);
    std::uint64_t bits=0x915c84f02553ULL;
    for(unsigned i=0;i<10000;i++) {
        bits^=bits<<13;bits^=bits>>7;bits^=bits<<17;
        double value=std::bit_cast<double>(bits);
        if(!std::isfinite(value))continue;
        auto text=J(value).dump();double parsed=number(text.c_str());
        assert(std::bit_cast<std::uint64_t>(value)==std::bit_cast<std::uint64_t>(parsed));
    }
    auto snapshot=J::parse(R"({"mode":"live","games":[{"id":"PPSA00001","minutes":12.75,"timeKnown":true}],"trophies":[]})");
    for(unsigned i=0;i<3;i++) {
        auto result=trofy::public_catalog(trofy::update_catalog(1,snapshot.dump()));
        assert(J::parse(result)["games"][0]["minutes"]==12.75);
    }
    std::atomic<bool> passed{true};std::vector<std::thread> threads;
    for(unsigned i=0;i<4;i++)threads.emplace_back([&] {
        for(unsigned n=0;n<1000;n++)if(number("1.2345678901234567e-100")!=1.2345678901234567e-100)passed=false;
    });
    for(auto& thread:threads)thread.join();
    assert(passed&&broken_calls==0);
    std::cout<<"PASS: JSON decimals bypass broken libc conversion, preserve endptr/precision, ignore comma locale and use thread-local scratch\n";
}
