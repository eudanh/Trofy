#include "../native/persistent_store.hpp"
#include "../native/catalog_merge.hpp"
#include <cassert>
#include <iostream>
using J=trofy::CatalogJson;
J item(const char* id,const char* title){return {{"id",id},{"title",title},{"minutes",2},{"timeKnown",true},{"earned",1},{"total",2},{"trophiesKnown",true},{"detailLoaded",true},{"lastPlayed","2026-10-18T10:00:00Z"}};}
J data(J games){return {{"mode","live"},{"games",games},{"trophies",J::array()},{"memories",J::array()},{"diagnostics",J::array()}};}
int main(){
 assert(std::string(trofy::store_mode())=="CACHE:SESSION_ONLY");
 assert(trofy::cached_catalog(1).empty()&&trofy::cached_preferences(1).empty());
 assert(!trofy::save_preferences(1,"{}"));
 trofy::OriginalImage image;image.width=image.height=1;image.argb={0xffabcdef};
 assert(!trofy::save_artwork(1,"cover","PPSA00001",image));assert(!trofy::cached_artwork(1,"cover","PPSA00001",image,4));
 auto first=data(J::array({item("PPSA00001","First"),item("PPSA00002","Second")}));
 auto initial=J::parse(trofy::update_catalog(1,first.dump()));assert(initial["games"].size()==2);
 auto partial=data(J::array({item("PPSA00002","Second")}));partial["partial"]=true;
 auto retained=J::parse(trofy::update_catalog(1,partial.dump()));assert(retained["games"].size()==2);
 auto invalid=J::parse(trofy::update_catalog(1,"{}"));assert(invalid["games"].size()==2&&invalid["partial"]==true);
 auto other=J::parse(trofy::update_catalog(2,data(J::array({item("PPSA00003","Other")})).dump()));assert(other["games"].size()==1&&other["cacheProfile"]==2);
 auto returned=J::parse(trofy::update_catalog(1,partial.dump()));assert(returned["games"].size()==1);
 std::cout<<"PASS: native session-only backend survives unavailable disk APIs, keeps foreground history and isolates profiles\n";
}
