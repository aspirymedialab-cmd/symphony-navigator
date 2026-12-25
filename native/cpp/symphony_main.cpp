#include "symphony_gal.hpp"

#include <iostream>

int main() {
    using namespace symphony::gal;

    SymphonyGraphicsRouter router(detectHostPlatform());
    const auto gpu = router.initializeWebGpu(true);

    std::cout << "Symphony Web Kit GAL (C++20)\n";
    std::cout << "Adapter: " << router.adapterInfo().deviceName << "\n";
    std::cout << "API:     " << router.adapterInfo().apiVersion << "\n";
    std::cout << "Shader:  " << router.adapterInfo().shaderTarget << "\n";
    std::cout << "WebGPU:  " << gpu.adapterDescription << "\n\n";

    std::vector<RenderCommand> frameCommands{
        CmdCreateBuffer{"vbo_symphony_scene", 12288, true},
        CmdBeginRenderPass{"SymphonyPrimaryPass", RgbaColor{0.04f, 0.09f, 0.16f, 1.0f}, true},
        CmdSetViewport{ViewportRect{0, 0, 1280, 720, 0, 1}},
        CmdSetScissorRect{ScissorRect{0, 0, 1280, 720}},
        CmdBindPipeline{"symphony_pbr_pso", false, "// WGSL entry"},
        CmdSetUniform{0, "uFrame", {1.25f, 1280.0f, 720.0f, 0.0f}},
        CmdDraw{384, 1, 0, 0},
        CmdEndRenderPass{},
        CmdPresent{router.adapterInfo().swapchainType},
    };

    const auto trace = router.submitFrame(frameCommands);
    for (const auto& line : trace) {
        std::cout << "  " << line << "\n";
    }

    return 0;
}
