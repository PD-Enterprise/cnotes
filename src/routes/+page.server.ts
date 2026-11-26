import { getNotes } from '$lib/api/get-notes';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, request }) => {
	const session = await locals.auth();
	if (!session?.user) {
		return {
			notes: [],
			notesError: null,
			notesLoaded: false
		};
	}

	const cookieHeader = request.headers.get('cookie') || '';
	try {
		const [success, error, , data] = await getNotes(cookieHeader);
		if (error || !success) {
		return {
			notes: [],
			notesError: 'Error fetching notes',
			notesLoaded: false
		};
		}

		const notes = Array.isArray(data)
			? [...data].sort((a, b) => {
					const dateA = new Date(a.dateUpdated || 0).getTime();
					const dateB = new Date(b.dateUpdated || 0).getTime();
					return dateB - dateA;
				})
			: [];

		return {
			notes,
			notesError: null,
			notesLoaded: true
		};
	} catch {
		return {
			notes: [],
			notesError: 'Backend service unavailable',
			notesLoaded: false
		};
	}
};
