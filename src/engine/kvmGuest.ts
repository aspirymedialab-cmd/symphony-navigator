/**
 * Symphony Web Kit — Built-in KVM & virtio-gpu Guest Console Model
 * Provides an interactive model of how isolated browser tabs run inside
 * lightweight KVM micro-VMs and forward rendering commands over a virtio-gpu
 * ring buffer into the host Symphony GAL router (Vulkan / Metal).
 */

import { HostPlatform, NativeBackendType, resolveBackendForPlatform } from './gal/types';

export interface KvmGuestConfig {
  vmName: string;
  vcpuCount: number;
  memoryMb: number;
  virtioGpuEnabled: boolean;
  sandboxMode: 'strict-tab' | 'gpu-shared' | 'offline-isolated';
  vramMb: number;
}

export interface KvmRingPacket {
  id: number;
  timestamp: string;
  opcode:
    | 'VIRTIO_GPU_CMD_GET_DISPLAY_INFO'
    | 'VIRTIO_GPU_CMD_RESOURCE_CREATE_2D'
    | 'VIRTIO_GPU_CMD_CTX_CREATE'
    | 'VIRTIO_GPU_CMD_SUBMIT_3D'
    | 'VIRTIO_GPU_CMD_RESOURCE_FLUSH';
  payloadBytes: number;
  targetBackend: NativeBackendType;
  status: 'ACK' | 'QUEUED';
  summary: string;
}

export interface KvmRegisterSnapshot {
  rip: string;
  rsp: string;
  cr3: string;
  rflags: string;
  gpaBase: string;
  irqPending: number;
}

export const DEFAULT_KVM_CONFIG: KvmGuestConfig = {
  vmName: 'symphony-tab-01',
  vcpuCount: 4,
  memoryMb: 1024,
  virtioGpuEnabled: true,
  sandboxMode: 'strict-tab',
  vramMb: 256,
};

export function createInitialRegisters(step: number): KvmRegisterSnapshot {
  const hex = (base: number, delta: number) =>
    '0x' + (base + delta).toString(16).toUpperCase().padStart(12, '0');
  return {
    rip: hex(0xffffffff81204000, step * 0x18),
    rsp: hex(0xffffc900001f3e00, -((step % 8) * 0x10)),
    cr3: '0x000000001A402000',
    rflags: '0x0000000000000246',
    gpaBase: '0x00000000C0000000',
    irqPending: step % 3 === 0 ? 1 : 0,
  };
}

export function createVirtioPacket(
  seq: number,
  opcode: KvmRingPacket['opcode'],
  platform: HostPlatform,
  summary: string,
  payloadBytes = 256,
  backendOverride?: NativeBackendType
): KvmRingPacket {
  const targetBackend = backendOverride ?? resolveBackendForPlatform(platform);
  const now = new Date();
  const timestamp = now.toTimeString().slice(0, 8);
  return {
    id: seq,
    timestamp,
    opcode,
    payloadBytes,
    targetBackend,
    status: 'ACK',
    summary,
  };
}
