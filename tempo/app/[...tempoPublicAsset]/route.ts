// @tempo-generated app public asset server
import { publicAsset } from "../../tempo-public-assets.mjs";
export async function GET(request: Request) {
  return await publicAsset(request.url, process.cwd())
    ?? new Response("Not found", { status: 404 });
}
