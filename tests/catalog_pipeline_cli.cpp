// Local PC only: exercise the collected bytes through the actual native cache boundary.
#include "../native/persistent_store.hpp"
#include "../native/catalog_merge.hpp"
#include <fstream>
#include <iostream>
#include <iterator>
int main(int argc,char** argv) {
 if(argc!=2)return 2;
 std::ifstream file(argv[1]);
 if(!file)return 2;
 std::string bytes{std::istreambuf_iterator<char>(file),{}};
 if(!trofy::valid_catalog(trofy::parse_catalog(bytes)))return 3;
 for(unsigned i=0;i<3;++i) {
  auto merged=trofy::update_catalog(1,bytes);
  auto public_bytes=trofy::public_catalog(merged);
  if(public_bytes.empty())return 1;
 }
 std::cout<<"PASS: repeated native catalog merge and publication\n";
}
