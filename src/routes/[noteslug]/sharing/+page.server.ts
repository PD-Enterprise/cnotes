import { getNote } from "$lib/api/get-note";
import { returnJson } from "$lib/utils/returnJson";
import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ params, fetch, locals, request }) => {
    const slug = params.noteslug;
    const cookieHeader = request.headers.get('cookie') || '';

    try {
        const [success, error, message, data] = await getNote(cookieHeader, slug, 'metadata');
        if (error || !success) {
            return returnJson(data, message, null, error).json();
        }
        return returnJson(200, 'Note fetched successfully', data, null).json();
    } catch (error) {
        return returnJson(503, 'Error fetching note metadata', null, error).json();
    }
}