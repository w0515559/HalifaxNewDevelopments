import demoFile from "./demo-developments.json";
import verifiedFile from "./verified-developments.json";
import { loadDemo, loadVerified } from "./records";

/** Verified and demo records are loaded from separate files and never merged. */
export const verifiedData = loadVerified(verifiedFile);
export const demoRecords = loadDemo(demoFile);
