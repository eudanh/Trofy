#include "update_service.hpp"
#include "update_http.hpp"
#include <cassert>
#include <cstring>
#include <filesystem>
#include <iostream>
#include <vector>

extern const char* trofy_update_test_root;

namespace {
std::vector<unsigned char> synthetic_exfat(std::size_t bytes = 1024 * 1024 + 4096) {
    std::vector<unsigned char> img(bytes, 0);
    const unsigned char hdr[] = {0xEB, 0x76, 0x90, 'E', 'X', 'F', 'A', 'T', ' ', ' ', ' '};
    std::memcpy(img.data(), hdr, sizeof(hdr));
    const unsigned char ppsa[] = {'P', 0, 'P', 0, 'S', 0, 'A', 0, '0', 0, '9', 0, '1', 0, '1', 0, '1', 0};
    const unsigned char eboot[] = {'e', 0, 'b', 0, 'o', 0, 'o', 0, 't', 0, '.', 0, 'b', 0, 'i', 0, 'n', 0};
    std::memcpy(img.data() + 4096, ppsa, sizeof(ppsa));
    std::memcpy(img.data() + 4200, eboot, sizeof(eboot));
    return img;
}

void test_unit() {
    trofy::SemVer v;
    assert(trofy::parse_semver("0.3.45", v) && v.valid && v.major == 0 && v.minor == 3 && v.patch == 45);
    assert(trofy::parse_semver("v0.3.46", v) && v.patch == 46);
    assert(!trofy::parse_semver("0.3.46-rc1", v));
    assert(!trofy::parse_semver("0.3", v));

    assert(trofy::is_newer_version("0.3.46", "0.3.45"));
    assert(trofy::is_newer_version("v0.4.0", "0.3.45"));
    assert(!trofy::is_newer_version("0.3.45", "0.3.45"));
    assert(!trofy::is_newer_version("0.3.42", "0.3.45"));

    assert(trofy_is_allowed_update_url("https://github.com/eudanh/Trofy-updates/releases/download/v0.3.46/Trofy.exfat", 0) == 1);
    assert(trofy_is_allowed_update_url("https://release-assets.githubusercontent.com/file.exfat", 0) == 1);
    assert(trofy_is_allowed_update_url("https://objects.githubusercontent.com/file.exfat", 0) == 1);
    assert(trofy_is_allowed_update_url("http://github.com/eudanh/Trofy-updates/releases/latest/download/Trofy-update.json", 0) == 0);
    assert(trofy_is_allowed_update_url("https://github.com@evil.com/Trofy.exfat", 0) == 0);
    assert(trofy_is_allowed_update_url("https://github.com:8443/Trofy.exfat", 0) == 0);
    assert(trofy_is_allowed_update_url("https://evil.com/Trofy.exfat", 0) == 0);
    assert(trofy_is_allowed_update_url("https://[127.0.0.1]/Trofy.exfat", 1) == 0);
    assert(trofy_is_allowed_update_url("http://127.0.0.1:8080/Trofy-update.json", 1) == 1);
    assert(trofy_is_allowed_update_url("http://127.0.0.1:8080/Trofy-update.json", 0) == 0);

    assert(trofy::is_safe_homebrew_exfat_name("Trofy.exfat"));
    assert(trofy::is_safe_homebrew_exfat_name("Trofy (1).exfat"));
    assert(trofy::is_safe_homebrew_exfat_name("Trofy (2).exfat"));
    assert(trofy::is_safe_homebrew_exfat_name("Trofy-PPSA09111-0.3.45.exfat"));
    assert(!trofy::is_safe_homebrew_exfat_name(" Trofy.exfat"));
    assert(!trofy::is_safe_homebrew_exfat_name("../Trofy.exfat"));
    assert(!trofy::is_safe_homebrew_exfat_name(".hidden.exfat"));
    assert(!trofy::is_safe_homebrew_exfat_name("OtherHomebrew.exfat"));

    auto good = synthetic_exfat();
    assert(trofy::exfat_contains_trofy_markers(good.data(), good.size()));
    std::vector<unsigned char> bad_magic = good;
    bad_magic[3] = 'X';
    assert(!trofy::exfat_contains_trofy_markers(bad_magic.data(), bad_magic.size()));
    std::vector<unsigned char> missing_id = good;
    missing_id[4096] = 'X';
    assert(!trofy::exfat_contains_trofy_markers(missing_id.data(), missing_id.size()));

    const std::string sha(64, 'a');
    const std::string manifest = R"({
      "version": "0.3.46",
      "assets": {
        "exfat": {
          "name": "Trofy.exfat",
          "url": "https://github.com/eudanh/Trofy-updates/releases/download/v0.3.46/Trofy.exfat",
          "size": 134217728,
          "sha256": ")" + sha + R"("
        }
      },
      "notes": {
        "pt-BR": ["Correção 1", "Melhoria 2"],
        "en": ["Fix 1"]
      }
    })";
    auto parsed = trofy::parse_update_manifest(manifest, "0.3.45", "pt-BR", false);
    assert(parsed.valid);
    assert(parsed.version == "0.3.46");
    assert(parsed.notes.size() == 2 && parsed.notes[0] == "Correção 1");

    const std::string bad_url_manifest = R"({
      "version": "0.3.46",
      "assets": { "exfat": { "url": "https://evil.com/Trofy.exfat", "size": 134217728, "sha256": ")" + sha + R"(" } }
    })";
    auto rejected = trofy::parse_update_manifest(bad_url_manifest, "0.3.45", "en", false);
    assert(!rejected.valid && rejected.error == "UPDATE:MANIFEST_URL");
}
}

int main() {
    test_unit();
    std::cout << "PASS: updater unit checks\n";
    return 0;
}
