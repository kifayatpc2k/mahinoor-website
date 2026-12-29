// Customized Tideglass. Use with package 0.1.0-prototype.3.
import { configurationContract as contract } from "./src/configuration.js";

const saved = {
  "mediaProvenance": [],
  "assetId": "tideglass",
  "assetVersion": "0.1.0-prototype.3",
  "configurationSchemaVersion": 1,
  "values": {
    "glassSize": 100,
    "glassTint": "#438d78",
    "sandColor": "#e6d4ad",
    "sunlight": 100,
    "speed": 100
  }
};
if (saved.assetId !== contract.templateId || saved.configurationSchemaVersion !== contract.schemaVersion) throw new Error("Settings do not match this asset configuration contract.");
const values = contract.normalize(saved.values);
if (JSON.stringify(values) !== JSON.stringify(saved.values)) throw new Error("Settings are invalid for this package. Export them again.");
export default contract.toRuntimeOptions(values);
