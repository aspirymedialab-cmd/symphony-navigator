cmake_minimum_required(VERSION 3.22)
project(SymphonyWebKitGAL LANGUAGES CXX)

set(CMAKE_CXX_STANDARD 20)
set(CMAKE_CXX_STANDARD_REQUIRED ON)

option(SYMPHONY_ENABLE_OROCHI "Enable AMD Orochi dynamic HIP/CUDA backend" ON)
option(SYMPHONY_ENABLE_RTXKIT "Enable NVIDIA RTX Kit backend" ON)
option(SYMPHONY_ENABLE_OPENCL "Enable OpenCL 3.0 compute backend" ON)

add_library(symphony_gal SHARED
    symphony_backends.cpp
)
target_include_directories(symphony_gal PUBLIC ${CMAKE_CURRENT_SOURCE_DIR})

if(WIN32)
    target_compile_definitions(symphony_gal PRIVATE SYMPHONY_PLATFORM_WINDOWS)
    target_link_libraries(symphony_gal PRIVATE d3d12 dxgi opengl32)
elseif(APPLE)
    target_compile_definitions(symphony_gal PRIVATE SYMPHONY_PLATFORM_MACOS)
    target_link_libraries(symphony_gal PRIVATE "-framework Metal" "-framework QuartzCore" "-framework OpenGL")
else()
    target_compile_definitions(symphony_gal PRIVATE SYMPHONY_PLATFORM_LINUX)
    target_link_libraries(symphony_gal PRIVATE dl pthread)
endif()

add_executable(symphony_gal_cli symphony_main.cpp)
target_link_libraries(symphony_gal_cli PRIVATE symphony_gal)
