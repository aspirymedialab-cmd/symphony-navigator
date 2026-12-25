import React, { useState } from 'react';
import { Play, Pause, RotateCcw, Send } from 'lucide-react';
import { BACKEND_LABELS, HostPlatform, NativeBackendType } from '../engine/gal/types';
import {
  createInitialRegisters,
  createVirtioPacket,
  DEFAULT_KVM_CONFIG,
  KvmGuestConfig,
  KvmRingPacket,
} from '../engine/kvmGuest';

export interface KvmConsoleViewProps {
  platform: HostPlatform;
  activeBackend: NativeBackendType;
  onForwardToGal: () => void;
}

export const KvmConsoleView: React.FC<KvmConsoleViewProps> = ({
  platform,
  activeBackend,
  onForwardToGal,
}) => {
  const [config, setConfig] = useState<KvmGuestConfig>(DEFAULT_KVM_CONFIG);
  const [running, setRunning] = useState(true);
  const [step, setStep] = useState(3);
  const [packets, setPackets] = useState<KvmRingPacket[]>(() => [
    createVirtioPacket(1, 'VIRTIO_GPU_CMD_GET_DISPLAY_INFO', platform, 'Queried virtual 1280x720 output', 64, activeBackend),
    createVirtioPacket(2, 'VIRTIO_GPU_CMD_CTX_CREATE', platform, 'Bound guest render context to host GAL', 128, activeBackend),
    createVirtioPacket(3, 'VIRTIO_GPU_CMD_RESOURCE_CREATE_2D', platform, 'Allocated RGBA8 scanout surface', 512, activeBackend),
  ]);

  const backendLabel = BACKEND_LABELS[activeBackend];
  const regs = createInitialRegisters(step);

  const dispatchPacket = (
    opcode: KvmRingPacket['opcode'],
    summary: string,
    payloadBytes: number
  ) => {
    const nextSeq = step + 1;
    setStep(nextSeq);
    setPackets((prev) => [
      createVirtioPacket(nextSeq, opcode, platform, summary, payloadBytes, activeBackend),
      ...prev.slice(0, 14),
    ]);
    if (opcode === 'VIRTIO_GPU_CMD_SUBMIT_3D') {
      onForwardToGal();
    }
  };

  const resetGuest = () => {
    setStep(1);
    setRunning(true);
    setPackets([
      createVirtioPacket(1, 'VIRTIO_GPU_CMD_GET_DISPLAY_INFO', platform, 'Guest reset; re-queried display info', 64, activeBackend),
    ]);
  };

  return (
    <div className="mx-auto max-w-[1280px] px-6 py-8 space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div className="space-y-1.5">
          <h1 className="text-2xl md:text-3xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            KVM &amp; virtio-gpu Console
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Interactive model of a sandboxed Symphony tab micro-VM forwarding GPU commands across a
            virtio-gpu ring buffer to {backendLabel}.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setRunning((r) => !r)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#0078D4] hover:bg-[#006abc] rounded-md whitespace-nowrap shrink-0 cursor-pointer"
          >
            {running ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            {running ? 'Pause Guest' : 'Resume Guest'}
          </button>
          <button
            type="button"
            onClick={resetGuest}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-[#161B22] border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-md whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Guest Configuration & Registers */}
        <section className="lg:col-span-4 space-y-6">
          <div className="bg-white dark:bg-[#161B22] border border-slate-200 dark:border-slate-800 rounded-lg p-5 space-y-4">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Guest Configuration
            </h2>

            <div className="space-y-3 text-xs">
              <label className="block space-y-1">
                <span className="text-slate-500 dark:text-slate-400">vCPU allocation</span>
                <select
                  value={config.vcpuCount}
                  onChange={(e) => setConfig({ ...config, vcpuCount: Number(e.target.value) })}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100"
                >
                  <option value={2}>2 vCPUs</option>
                  <option value={4}>4 vCPUs</option>
                  <option value={8}>8 vCPUs</option>
                </select>
              </label>

              <label className="block space-y-1">
                <span className="text-slate-500 dark:text-slate-400">Guest memory</span>
                <select
                  value={config.memoryMb}
                  onChange={(e) => setConfig({ ...config, memoryMb: Number(e.target.value) })}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100"
                >
                  <option value={512}>512 MB</option>
                  <option value={1024}>1024 MB</option>
                  <option value={2048}>2048 MB</option>
                </select>
              </label>

              <label className="block space-y-1">
                <span className="text-slate-500 dark:text-slate-400">Isolation policy</span>
                <select
                  value={config.sandboxMode}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      sandboxMode: e.target.value as KvmGuestConfig['sandboxMode'],
                    })
                  }
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100"
                >
                  <option value="strict-tab">Strict per-tab VM</option>
                  <option value="gpu-shared">Shared virtio-gpu queue</option>
                  <option value="offline-isolated">Offline isolated vault</option>
                </select>
              </label>
            </div>

            <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
              <div className="text-xs text-slate-500 dark:text-slate-400">Dispatch ring command</div>
              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  disabled={!running}
                  onClick={() =>
                    dispatchPacket(
                      'VIRTIO_GPU_CMD_SUBMIT_3D',
                      `Forwarded 3D command batch to host ${backendLabel} queue`,
                      1024
                    )
                  }
                  className="inline-flex items-center justify-between px-3 py-2 text-xs font-medium bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 dark:hover:bg-slate-700 text-white rounded-md cursor-pointer disabled:opacity-50"
                >
                  <span>Submit 3D Batch to GAL</span>
                  <Send className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  disabled={!running}
                  onClick={() =>
                    dispatchPacket(
                      'VIRTIO_GPU_CMD_RESOURCE_FLUSH',
                      `Flushed scanout surface to ${backendLabel} presenter`,
                      256
                    )
                  }
                  className="inline-flex items-center justify-between px-3 py-2 text-xs font-medium bg-white dark:bg-[#161B22] border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200 rounded-md cursor-pointer disabled:opacity-50"
                >
                  <span>Flush Scanout Surface</span>
                  <Send className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-[#161B22] border border-slate-200 dark:border-slate-800 rounded-lg p-5 space-y-3">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              vCPU Register Snapshot
            </h2>
            <dl className="grid grid-cols-1 gap-2 font-mono text-xs tabular-nums">
              {Object.entries(regs).map(([key, value]) => (
                <div
                  key={key}
                  className="flex items-center justify-between py-1 border-b border-slate-100 dark:border-slate-800/70 last:border-0"
                >
                  <dt className="text-slate-500 dark:text-slate-400 uppercase">{key}</dt>
                  <dd className="text-slate-900 dark:text-slate-100">{String(value)}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        {/* Ring Buffer Stream */}
        <section className="lg:col-span-8 bg-white dark:bg-[#161B22] border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5 border-b border-slate-200 dark:border-slate-800">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              virtio-gpu Command Ring Buffer
            </h2>
            <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
              {config.vmName} · {config.vcpuCount} vCPU · {config.memoryMb} MB ·{' '}
              {running ? 'Running' : 'Paused'}
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-900/60 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                  <th className="py-2.5 px-4 font-medium w-12 text-right">Seq</th>
                  <th className="py-2.5 px-4 font-medium w-24">Time</th>
                  <th className="py-2.5 px-4 font-medium">Opcode</th>
                  <th className="py-2.5 px-4 font-medium w-20 text-right">Bytes</th>
                  <th className="py-2.5 px-4 font-medium w-24">Target</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                {packets.map((pkt) => (
                  <tr key={pkt.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                    <td className="py-2.5 px-4 font-mono tabular-nums text-right text-slate-400 align-top">
                      {pkt.id}
                    </td>
                    <td className="py-2.5 px-4 font-mono tabular-nums text-slate-500 dark:text-slate-400 align-top">
                      {pkt.timestamp}
                    </td>
                    <td className="py-2.5 px-4 align-top">
                      <div className="font-mono text-slate-900 dark:text-slate-100">{pkt.opcode}</div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                        {pkt.summary}
                      </div>
                    </td>
                    <td className="py-2.5 px-4 font-mono tabular-nums text-right text-slate-700 dark:text-slate-300 align-top">
                      {pkt.payloadBytes}
                    </td>
                    <td className="py-2.5 px-4 font-mono uppercase text-[#0078D4] dark:text-sky-400 align-top">
                      {pkt.targetBackend}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
};
