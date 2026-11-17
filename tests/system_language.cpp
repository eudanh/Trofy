#include "../native/system_language.hpp"
#include "../native/reader_protocol.hpp"
#include <cassert>
#include <cstring>
#include <initializer_list>
int main(){
    for(int id:{-1,1,2,3,7,17,20,22,999}){
        trofy::ReaderFrame f{{'T','F','Q','2'},1,123,1000,trofy::language_tag(id)};
        assert(trofy::reader_request_frame(f,"TFQ2",2400));
        assert(!trofy::reader_frame(f,"TFQ2",1,123,2400));
        assert(std::strcmp(trofy::system_language(0,trofy::request_language_id(f)),trofy::system_language(0,id))==0);
    }
    for(unsigned tag:{1u,5u,0x544c0000u,0x544c0005u,0xffffffffu}){
        trofy::ReaderFrame f{{'T','F','Q','2'},1,123,1000,tag};
        assert(!trofy::reader_request_frame(f,"TFQ2",2400));
    }

    for(int id:{7,17})assert(std::strcmp(trofy::system_language(0,id),"pt-BR")==0);
    for(int id:{3,20})assert(std::strcmp(trofy::system_language(0,id),"es")==0);
    for(int id:{2,22})assert(std::strcmp(trofy::system_language(0,id),"fr")==0);
    for(int id:{-1,0,1,18,21,999})assert(std::strcmp(trofy::system_language(0,id),"en")==0);
    assert(std::strcmp(trofy::system_language(-1,17),"en")==0);
    assert(std::strcmp(trofy::language_candidates(0,17)[0],"pt-BR")==0);
    assert(std::strcmp(trofy::language_candidates(0,20)[0],"es-ES")==0);
    assert(std::strcmp(trofy::language_candidates(0,22)[0],"fr-FR")==0);
    assert(std::strcmp(trofy::language_candidates(-1,17)[0],"en-US")==0);
}
