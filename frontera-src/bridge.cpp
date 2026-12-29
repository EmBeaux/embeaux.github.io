// A compact view of Frontera's authored village and five of its daily routes.
// The game owns the height field, settlement layout, schedules and collisions.
#include <emscripten/emscripten.h>

#include <array>
#include <cmath>
#include <string_view>
#include <vector>

#include "village/residents/routine.hpp"
#include "world/terrain/island.hpp"
#include "world/terrain/terrain.hpp"

namespace {
using namespace frontera;

struct Model {
    std::string_view file;
    float centerX, centerZ, height;
};
constexpr Model models[] = {
#include "marches_bounds.inc"
};
constexpr std::array cast{Trade::Shepherd, Trade::Courier, Trade::Miller,
                          Trade::Herbalist, Trade::Farmer};
struct View {
    std::array<std::array<float, 10>, kVillageBuildingPlotCount> houses{};
    std::vector<BoxCollider> walls;
    std::array<Route, cast.size()> routes;
    std::array<Round, cast.size()> people{};
    Vec3 resolved{};
    bool initialized = false;
};
View scene;
}  // namespace

extern "C" {
EMSCRIPTEN_KEEPALIVE int island_init() {
    if (scene.initialized) return 1;
    // current_island() supplies the engine's own seed-1, Placement::Authored
    // preview. All native sampling calls share that same immutable survey.
    const auto& plots = current_island().village.plots;
    std::vector<Vec3> doors;
    scene.walls.clear();
    for (std::size_t i = 0; i < plots.size(); ++i) {
        const auto& p = plots[i];
        std::size_t id = 0;
        while (id < std::size(models) && models[id].file != p.model) ++id;
        if (id == std::size(models)) return 0;
        const auto& m = models[id];
        const auto [w, d] = house_shell(p.model);
        const float y = terrain_height(p.center_x, p.center_z);
        const float c = std::cos(p.yaw), s = std::sin(p.yaw);
        // Match the recentering and doorway in the game's Marches loader.
        const float x = p.center_x - kBuildingMetersPerPackUnit * (c*m.centerX + s*m.centerZ);
        const float z = p.center_z - kBuildingMetersPerPackUnit * (c*m.centerZ - s*m.centerX);
        const float offset = m.file == "smithy.glb" ? -.59f : 0.f;
        const float h = m.height * kBuildingMetersPerPackUnit;
        doors.push_back({x + c*offset + s*d*.5f, y, z - s*offset + c*d*.5f});
        scene.houses[i] = {p.center_x, y, p.center_z, p.yaw, w, d, float(id),
                           doors.back().x, doors.back().z, h};
        // This small exterior walk treats each shell as a single solid.
        scene.walls.push_back({x, z, w*.5f, d*.5f, c, -s, s, c, y+h});
    }
    Timetable day;
    day.plan(doors);
    for (std::size_t i = 0; i < cast.size(); ++i)
        scene.routes[i] = std::move(day.routes[int(cast[i])]);
    scene.initialized = true;
    return 1;
}

EMSCRIPTEN_KEEPALIVE float height(float x, float z) {
    return terrain_height(x, z);
}

// Columns: center XYZ, yaw, shell width/depth, model ID, door XZ, height.
EMSCRIPTEN_KEEPALIVE float house(unsigned index, unsigned column) {
    if (index >= scene.houses.size() || column >= scene.houses.front().size()) return 0;
    return scene.houses[index][column];
}

EMSCRIPTEN_KEEPALIVE void sample(double seconds) {
    if (!scene.initialized || !std::isfinite(seconds)) return;
    double t = std::fmod(seconds, 60.);
    if (t < 0) t += 60.;
    for (std::size_t i = 0; i < cast.size(); ++i)
        scene.people[i] = scene.routes[i].at(float(t));
}

EMSCRIPTEN_KEEPALIVE float resident(unsigned index, unsigned column) {
    if (index >= scene.people.size()) return 0;
    const Round& r = scene.people[index];
    const std::array values{r.p.x, r.p.y, r.p.z, r.yaw, r.stride,
                            r.walking, r.work, r.sleep, r.elapsed};
    return column < values.size() ? values[column] : 0;
}

EMSCRIPTEN_KEEPALIVE void resolve(float x, float z) {
    scene.resolved = resolve_cylinder_against_boxes({x, terrain_height(x, z), z}, .35f,
                                                    scene.walls);
}

EMSCRIPTEN_KEEPALIVE float resolved(unsigned axis) {
    return axis == 0 ? scene.resolved.x : scene.resolved.z;
}
}
