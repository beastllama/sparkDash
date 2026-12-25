import { act } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { makeSpark } from "./testing/fixtures";
import { render, flush } from "./testing/render";
import App from "./App";

const mocks = vi.hoisted(() => ({
  snapshot: {} as Record<string, unknown>,
  navigate: vi.fn(),
  replace: vi.fn(),
  fetchSettings: vi.fn(),
  fetchHealth: vi.fn(),
  fetchUpdateStatus: vi.fn(),
  fetchSparks: vi.fn(),
  reorderSparks: vi.fn(),
}));

vi.mock("./hooks/useSnapshot", () => ({ useSnapshot: () => mocks.snapshot }));
vi.mock("./hooks/useRoute", () => ({
  useAppRoute: () => ({ mode: "dashboard" }),
  useRoute: () => ({ navigate: mocks.navigate, replace: mocks.replace }),
}));
vi.mock("./hooks/useFleetAlerts", () => ({ useFleetAlerts: () => ({ rows: [], ready: false }) }));
vi.mock("./hooks/useBrowserAlerts", () => ({ useBrowserAlerts: () => {} }));
vi.mock("./hooks/useSmoothWheel", () => ({ useSmoothWheel: () => {} }));
vi.mock("./api/client", () => ({
  fetchSettings: mocks.fetchSettings,
  fetchHealth: mocks.fetchHealth,
  fetchUpdateStatus: mocks.fetchUpdateStatus,
  fetchSparks: mocks.fetchSparks,
  reorderSparks: mocks.reorderSparks,
}));
vi.mock("./components/OverviewPage/OverviewPage", () => ({ OverviewPage: () => null }));
vi.mock("./components/SparkPage/SparkPage", () => ({ SparkPage: () => null }));
vi.mock("./components/SparkPage/HermesUpdateDialog", () => ({ HermesUpdateDialog: () => null }));
vi.mock("./components/AddSparkDialog", () => ({
  AddSparkDialog: ({ open }: { open: boolean }) => (open ? <div data-lazy-dialog="add" /> : <div data-lazy-dialog="add-mounted" />),
}));
vi.mock("./components/EditSparkDialog", () => ({
  EditSparkDialog: ({ open }: { open: boolean }) => (open ? <div data-lazy-dialog="edit" /> : <div data-lazy-dialog="edit-mounted" />),
}));
vi.mock("./components/SettingsDialog", () => ({
  SettingsDialog: ({ open }: { open: boolean }) =>
    open ? <div data-lazy-dialog="settings" /> : <div data-lazy-dialog="settings-mounted" />,
}));
vi.mock("./components/HarnessWizard", () => ({
  HarnessWizard: ({ open }: { open: boolean }) =>
    open ? <div data-lazy-dialog="harness" /> : <div data-lazy-dialog="harness-mounted" />,
}));
vi.mock("./components/AccessTokenDialog", () => ({ AccessTokenPrompt: () => null }));

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
  mocks.snapshot = {
    sparks: [makeSpark("alpha")],
    activeId: "__overview__",
    activeSpark: null,
    connected: true,
    lastValidSnapshotAt: Date.now(),
    snapshotError: null,
    refreshInterval: 2000,
    setActiveId: vi.fn(),
    serverAlerts: [],
  };
  mocks.fetchSettings.mockResolvedValue({});
  mocks.fetchHealth.mockResolvedValue({ authMode: "token", version: "test" });
  mocks.fetchUpdateStatus.mockResolvedValue({
    enabled: true,
    currentVersion: "test",
    latestVersion: null,
    updateAvailable: null,
    notes: null,
    checkedAt: null,
  });
});

afterEach(() => {
  localStorage.clear();
});

describe("lazy dashboard dialogs", () => {
  it("does not mount Add, Edit, Settings, or Harness dialogs on the first paint", async () => {
    const { container } = render(<App />);
    await flush();
    expect(container.querySelector("[data-lazy-dialog]")).toBeNull();
  });

  it("mounts the Add Spark dialog only after the user asks to add a unit", async () => {
    const { container } = render(<App />);
    await flush();
    const add = container.querySelector<HTMLButtonElement>('button[aria-label="Add Spark or GPU host"]');
    expect(add).not.toBeNull();
    act(() => add!.click());
    await flush();
    expect(container.querySelector('[data-lazy-dialog="add"]')).not.toBeNull();
    expect(container.querySelector('[data-lazy-dialog="settings"]')).toBeNull();
    expect(container.querySelector('[data-lazy-dialog="edit"]')).toBeNull();
    expect(container.querySelector('[data-lazy-dialog="harness"]')).toBeNull();
  });
});
