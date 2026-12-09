import type { CSSProperties, ReactNode } from "react";
import type { DeviceSettings } from "@/types";
import { getDevice } from "@/lib/devices";
import { formatStatusBarTime } from "@/lib/i18n";
import { AirplaneIcon, BatteryIcon, CellularIcon, FocusMoonIcon, LocationIcon, WifiIcon } from "./StatusIcons";

export const IOS_FONT = "-apple-system, BlinkMacSystemFont, 'SF Pro Text', 'SF Pro Display', 'Helvetica Neue', 'Segoe UI', Roboto, Arial, sans-serif, 'Apple Color Emoji', 'Segoe UI Emoji', 'Noto Color Emoji'";

export function resolveStatusColors(device: DeviceSettings, contentBg?: string) {
  const dark = device.appearance === "dark";
  return {
    fg: device.iconColor || (dark ? "#ffffff" : "#000000"),
    bg: device.statusBarColor || contentBg || (dark ? "#000000" : "#ffffff"),
  };
}

export function IOSStatusBar({ device, background }: { device: DeviceSettings; background?: string }) {
  const spec = getDevice(device.model);
  const { fg, bg } = resolveStatusColors(device, background);
  const showCell = !device.airplaneMode;
  const showWifi = device.connection === "wifi" && device.wifiBars > 0;
  const earWidth = (spec.width - spec.islandWidth) / 2;
  return (
    <div
      data-part="status-bar"
      style={{ height: spec.statusBarHeight - 8, background: device.statusBarColor || "transparent", color: fg, position: "relative", display: "flex", alignItems: "center", fontFamily: IOS_FONT, flexShrink: 0 }}
    >
      <div style={{ width: earWidth, display: "flex", justifyContent: "center", alignItems: "center", gap: 5, paddingLeft: 12, paddingTop: 4 }}>
        <span style={{ fontSize: 17, fontWeight: 600, letterSpacing: -0.3, fontVariantNumeric: "tabular-nums" }}>{formatStatusBarTime(device.time, device.hour12)}</span>
        {device.showFocus && <FocusMoonIcon color={fg} />}
        {device.showLocation && <LocationIcon color={fg} />}
      </div>
      <div style={{ width: spec.islandWidth }} />
      <div style={{ width: earWidth, display: "flex", justifyContent: "center", alignItems: "center", gap: 6, paddingRight: 10, paddingTop: 4 }}>
        {device.airplaneMode && <AirplaneIcon color={fg} />}
        {showCell && <CellularIcon bars={device.cellularBars} color={fg} />}
        {showCell && device.connection !== "wifi" && (
          <span style={{ fontSize: 15, fontWeight: 600, letterSpacing: -0.2 }}>{device.connection}</span>
        )}
        {showWifi && <WifiIcon bars={device.wifiBars} color={fg} />}
        <BatteryIcon level={device.battery} showPercent={device.showBatteryPercent} charging={device.charging} lowPower={device.lowPower} color={fg} bg={bg} />
      </div>
    </div>
  );
}

export function DynamicIsland({ device }: { device: DeviceSettings }) {
  const spec = getDevice(device.model);
  return (
    <div
      data-part="dynamic-island"
      style={{ position: "absolute", top: spec.islandTop, left: "50%", transform: "translateX(-50%)", width: spec.islandWidth, height: spec.islandHeight, borderRadius: 999, background: "#000", zIndex: 30 }}
    />
  );
}

export function HomeIndicator({ device, color }: { device: DeviceSettings; color?: string }) {
  const dark = device.appearance === "dark";
  return (
    <div data-part="home-indicator" style={{ position: "absolute", bottom: 8, left: "50%", transform: "translateX(-50%)", width: 140, height: 5, borderRadius: 99, background: color || (dark ? "#ffffff" : "#000000"), zIndex: 30 }} />
  );
}

/**
 * Renderiza a tela do smartphone. `children` é o conteúdo do app (abaixo da barra de status).
 * As dimensões são em pontos iOS; a exportação aplica o pixelRatio.
 */
export function DeviceRenderer({
  device,
  children,
  screenBackground,
  statusBackground,
  withFrame,
  overlay,
}: {
  device: DeviceSettings;
  children: ReactNode;
  screenBackground: string;
  statusBackground?: string;
  withFrame?: boolean;
  overlay?: ReactNode;
}) {
  const spec = getDevice(device.model);
  const frame = withFrame ?? device.showFrame;
  const screen: CSSProperties = {
    width: spec.width,
    height: spec.height,
    position: "relative",
    overflow: "hidden",
    background: screenBackground,
    borderRadius: frame ? spec.screenRadius : 0,
    display: "flex",
    flexDirection: "column",
    fontFamily: IOS_FONT,
    WebkitFontSmoothing: "antialiased",
  };
  const inner = (
    <div style={screen} data-part="screen">
      {device.safeArea ? (
        <div style={{ background: statusBackground ?? "transparent", flexShrink: 0 }}>
          <IOSStatusBar device={device} background={statusBackground} />
        </div>
      ) : (
        <div style={{ position: "absolute", inset: "0 0 auto 0", zIndex: 25 }}>
          <IOSStatusBar device={device} background={statusBackground} />
        </div>
      )}
      {device.dynamicIsland && <DynamicIsland device={device} />}
      <div style={{ flex: 1, minHeight: 0, position: "relative", display: "flex", flexDirection: "column" }}>{children}</div>
      {device.homeIndicator && <HomeIndicator device={device} />}
      {overlay}
    </div>
  );
  if (!frame) return inner;
  return (
    <div
      data-part="device-frame"
      style={{
        padding: spec.bezel,
        borderRadius: spec.screenRadius + spec.bezel,
        background: "#000",
        boxShadow: `0 0 0 3px ${device.frameColor}, 0 0 0 4px rgba(255,255,255,0.08)`,
        margin: 4,
        position: "relative",
        width: "fit-content",
      }}
    >
      {inner}
    </div>
  );
}
