// Thunderhead OCTOPODS 00 + 01
// C++20, standard library only. Read-only inspection helpers.
// Build: c++ -std=c++20 -Wall -Wextra -pedantic octopods.cpp -o octopods
// Run from repository root: ./octopods 0  or  ./octopods 1
#include <filesystem>
#include <iostream>
#include <string_view>
#include <array>
#include <system_error>

namespace fs = std::filesystem;

struct Check {
    std::string_view path;
    std::string_view purpose;
};

constexpr std::array<Check, 5> foundations{{
    {"README.md", "project entry"},
    {"FOUNDATIONS.md", "guiding principles"},
    {"ROADMAP.md", "milestones"},
    {"docs/ARCHITECTURE.md", "architecture notes"},
    {"docs/REPOSITORY_TREE.md", "repository map"}
}};

constexpr std::array<Check, 6> structure{{
    {"thunderhead.py", "Python prototype"},
    {"tests/test_thunderhead.py", "prototype tests"},
    {"docs/index.html", "documentation site"},
    {"docs/style.css", "site design"},
    {"docs/OCTO_RESEARCH.md", "research notes"},
    {"examples/hello_world.py", "example"}
}};

template <std::size_t N>
int inspect(const fs::path& root, const std::array<Check, N>& checks) {
    int missing = 0;
    for (const auto& check : checks) {
        std::error_code error;
        const auto candidate = root / check.path;
        const bool exists = fs::is_regular_file(candidate, error);
        std::cout << (exists ? "[OK]      " : "[MISSING] ") << check.path
                  << "  (" << check.purpose << ")\n";
        if (!exists) ++missing;
    }
    std::cout << "\n" << (N - missing) << "/" << N << " expected files found.\n";
    return missing == 0 ? 0 : 1;
}

int main(int argc, char** argv) {
    if (argc != 2 || (std::string_view(argv[1]) != "0" &&
                      std::string_view(argv[1]) != "1")) {
        std::cerr << "Usage: octopods 0|1\n"
                  << "  0: Foundation checks\n"
                  << "  1: Repository scout\n"
                  << "Run from the Thunderhead repository root.\n";
        return 2;
    }

    const auto root = fs::current_path();
    if (std::string_view(argv[1]) == "0") {
        std::cout << "OCTOPOD 00 // FOUNDATION (read-only)\n";
        return inspect(root, foundations);
    }
    std::cout << "OCTOPOD 01 // SCOUT (read-only)\n";
    return inspect(root, structure);
}
