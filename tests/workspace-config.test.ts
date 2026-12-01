import assert from "node:assert/strict";
import { test } from "node:test";
import { previewChoices, resolveConfig, DEFAULT_CONFIG, type WorkspaceConfig } from "../src/lib/workspace-config";
import { buildScene } from "../src/lib/scene";

test("three monitors: a PC falls back on a short desk and returns to the tabletop on a long one", () => {
  const config: WorkspaceConfig = {
    ...DEFAULT_CONFIG,
    deskId: "graphite-lift-desk",
    deskSize: "xl",
    accessoryIds: ["monitors", "pc-tower"],
    accessoryOptions: { monitors: "triple", "pc-tower": "on-desk" },
  };
  const long = resolveConfig(config);
  assert.equal(long.accessories.find((a) => a.item.id === "monitors")?.option.screens, 3);
  assert.equal(long.accessories.find((a) => a.item.id === "pc-tower")?.option.id, "on-desk");

  const shortConfig = { ...config, deskSize: "standard" };
  const short = resolveConfig(shortConfig);
  assert.equal(short.accessories.find((a) => a.item.id === "pc-tower")?.option.id, "under");
  assert.match(previewChoices(shortConfig, "pc-tower").find((c) => c.option.id === "on-desk")?.reason ?? "", /185 cm or longer/);
  assert.equal(shortConfig.accessoryOptions["pc-tower"], "on-desk", "the wished-for placement is remembered");

  const restored = resolveConfig({ ...shortConfig, deskSize: "xl" });
  const pc = restored.accessories.find((a) => a.item.id === "pc-tower");
  assert.equal(pc?.option.id, "on-desk");
  assert.equal(pc?.layers[0].place.on, "surface");
  assert.deepEqual(buildScene(restored), buildScene(long), "the entire scene returns to its original placement");
});
