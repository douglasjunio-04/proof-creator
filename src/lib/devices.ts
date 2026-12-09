import type { DeviceModel } from "@/types";

// Dimensões em pontos (CSS px) e escala nativa. A exportação em 3x do
// iPhone 16 Pro Max resulta exatamente em 1320 × 2868 px.
export interface DeviceSpec {
  id: DeviceModel;
  label: string;
  width: number;
  height: number;
  nativeScale: number;
  screenRadius: number;
  statusBarHeight: number;
  islandWidth: number;
  islandHeight: number;
  islandTop: number;
  homeIndicatorHeight: number;
  bezel: number;
}

export const DEVICES: Record<DeviceModel, DeviceSpec> = {
  "iphone-16-pro-max": {
    id: "iphone-16-pro-max",
    label: "iPhone 16 Pro Max",
    width: 440,
    height: 956,
    nativeScale: 3,
    screenRadius: 62,
    statusBarHeight: 62,
    islandWidth: 126,
    islandHeight: 37,
    islandTop: 14,
    homeIndicatorHeight: 34,
    bezel: 14,
  },
  "iphone-16-pro": {
    id: "iphone-16-pro",
    label: "iPhone 16 Pro",
    width: 402,
    height: 874,
    nativeScale: 3,
    screenRadius: 58,
    statusBarHeight: 62,
    islandWidth: 124,
    islandHeight: 36,
    islandTop: 14,
    homeIndicatorHeight: 34,
    bezel: 13,
  },
  "iphone-16": {
    id: "iphone-16",
    label: "iPhone 16",
    width: 393,
    height: 852,
    nativeScale: 3,
    screenRadius: 55,
    statusBarHeight: 59,
    islandWidth: 124,
    islandHeight: 36,
    islandTop: 11,
    homeIndicatorHeight: 34,
    bezel: 13,
  },
};

export const getDevice = (m: DeviceModel) => DEVICES[m] ?? DEVICES["iphone-16-pro-max"];
