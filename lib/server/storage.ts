import "server-only";
import path from "path";

// Production points STORAGE_DIR outside the git checkout so deploys can't touch uploads.
const STORAGE_DIR = process.env.STORAGE_DIR || path.join(process.cwd(), "storage");

export const DOCUMENTS_DIR = path.join(STORAGE_DIR, "documents");
export const AVATARS_DIR = path.join(STORAGE_DIR, "avatars");
