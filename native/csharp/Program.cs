// Symphony Web Kit — C# Host Bootstrap (.NET 8)

using Symphony.WebKit.Gal;

using var router = new SymphonyGraphicsRouter();
var gpu = router.InitializeWebGpu(highPerformance: true);

Console.WriteLine("Symphony Web Kit GAL (C# / .NET 8)");
Console.WriteLine($"Platform: {router.Platform}");
Console.WriteLine($"Backend:  {router.AdapterInfo.ApiVersion}");
Console.WriteLine($"Shader:   {router.AdapterInfo.ShaderTarget}");
Console.WriteLine($"WebGPU:   {gpu.AdapterDescription}");
Console.WriteLine();

IRenderCommand[] frame =
[
    new CreateBufferCommand("vbo_symphony_scene", 12288),
    new BeginRenderPassCommand("SymphonyPrimaryPass", 0.04f, 0.09f, 0.16f, 1.0f),
    new SetViewportCommand(1280, 720),
    new BindPipelineCommand("symphony_pbr_pso", Wireframe: false),
    new DrawCommand(VertexCount: 384, InstanceCount: 1),
    new EndRenderPassCommand(),
    new PresentCommand(router.AdapterInfo.SwapchainType),
];

foreach (var line in router.SubmitFrame(frame))
{
    Console.WriteLine($"  {line}");
}
