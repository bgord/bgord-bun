import { CacheFileMustRevalidate } from "../../../cache-file.service";
import type { EndpointPort } from "../../../endpoint.port";
import type { RemoteFileStoragePort } from "../../../remote-file-storage.port";
import type * as VO from "../value-objects";

type Dependencies = { RemoteFileStorage: RemoteFileStoragePort };

export const GetProfileAvatar =
  (ProfileAvatar: VO.ProfileAvatarType, deps: Dependencies): EndpointPort =>
  async (context) => {
    const headers = context.request.headers();

    const userId = context.identity.authenticatedUserId();

    const key = ProfileAvatar.key(userId);

    const head = await deps.RemoteFileStorage.head(key);
    if (!head.exists) return new Response(null, { status: 404 });

    if (headers.get("if-none-match") === head.etag.get()) {
      return CacheFileMustRevalidate.notModified(head);
    }

    const stream = await deps.RemoteFileStorage.getStream(key);
    if (!stream) return new Response(null, { status: 404 });

    return new Response(stream, { headers: CacheFileMustRevalidate.fresh(head) });
  };
