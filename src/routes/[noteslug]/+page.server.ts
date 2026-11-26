import { getNote } from '$lib/api/get-note';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params, request }) => {
	const slug = params.noteslug;
	const cookieHeader = request.headers.get('cookie') || '';

	try {
		const [success, failed, message, data] = await getNote(cookieHeader, slug, 'metadata');
		if (failed || !success) {
			return {
				status: typeof data === 'number' ? data : 500,
				message,
				data: null,
				error: failed
			};
		}
		return {
			status: 200,
			message: 'Note fetched successfully',
			data,
			error: null
		};
	} catch (e) {
		return {
			status: 503,
			message: 'Error fetching note metadata',
			data: null,
			error: e
		};
	}
};
