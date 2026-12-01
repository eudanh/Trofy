#include "../native/persistent_store.hpp"
#include "../native/catalog_merge.hpp"
#include <cassert>
#include <iostream>
using J=trofy::CatalogJson;
J snapshot(J game){return {{"games",J::array({game})},{"trophies",J::array()},{"mode","live"}};}
int main(int argc,char**) {
 auto incomplete=snapshot({{"id","PPSA00001"},{"timeKnown",true}});
 if(argc>1) {
  // The previous validator accepted this as known time, then merge indexed
  // a missing field through a const JSON object, which calls __assert.
  trofy::update_catalog(1,incomplete.dump());
  trofy::update_catalog(1,snapshot({{"id","PPSA00001"},{"timeKnown",false}}).dump());
  return 0;
 }
 assert(!trofy::valid_catalog(incomplete));
 auto valid=snapshot({{"id","PPSA00001"},{"minutes",60},{"timeKnown",true},{"earned",1},{"total",3},{"trophiesKnown",true}});
 assert(trofy::valid_catalog(valid));
 for(const auto& key:{"minutes","earned","total"}) {
  auto bad=valid;bad["games"][0].erase(key);assert(!trofy::valid_catalog(bad));
 }
 for(const auto& key:{"indexComplete","partial","fromCache"}) {
  auto bad=valid;bad[key]="invalid";assert(!trofy::valid_catalog(bad));
 }
 auto bad=valid;bad["games"][0]["earned"]=4;assert(!trofy::valid_catalog(bad));
 trofy::update_catalog(1,valid.dump());
 auto retained=J::parse(trofy::update_catalog(1,incomplete.dump()));
 assert(retained["games"][0]["minutes"]==60&&retained["partial"]==true);
 auto later=J::parse(trofy::update_catalog(1,snapshot({{"id","PPSA00001"},{"timeKnown",false}}).dump()));
 assert(later["games"][0]["minutes"]==60);
 J with_trophies={{"cacheProfile",1u},
                  {"games",J::array({{{"id","PPSA00001"},{"minutes",60},{"timeKnown",true},{"earned",1},{"total",1},{"trophiesKnown",true},{"detailLoaded",true}}})},
                  {"trophies",J::array({{{"id","PPSA00001-0000"},{"gameId","PPSA00001"},{"title","First"},{"tier","bronze"},{"earned",true},{"stateKnown",true}}})},
                  {"mode","live"}};
 J deferred={{"games",J::array({{{"id","PPSA00001"},{"minutes",60},{"timeKnown",true},{"earned",1},{"total",1},{"trophiesKnown",true},{"detailLoaded",false}}})},
             {"trophies",J::array()},{"mode","live"}};
 auto merged=trofy::merge_catalog(with_trophies,deferred,1);
 assert(merged["trophies"].size()==1&&merged["trophies"][0]["id"]=="PPSA00001-0000");
 std::cout<<"PASS: incomplete and mistyped snapshots cannot poison the history cache\n";
}
