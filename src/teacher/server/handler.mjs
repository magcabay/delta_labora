// Server only. Never import this file from browser code: it will read TEACHER_API_KEY.

/**
 * Stub for POST /api/teacher. Throw an error with a status to reject a request.
 * @param {import('../../core/contracts.js').TeacherRequest} body
 * @returns {Promise<import('../../core/contracts.js').TeacherResponse>}
 */
export async function handleTeacher(body) {
  if (typeof body?.studentMessage !== 'string' || !body.experimentResult) {
    throw Object.assign(Error('experimentResult and studentMessage are required'), { status: 400 })
  }
  // TODO(C): call the model. Decide persuaded in code, from the required concepts.
  return { reply: 'Bağlantı çalışıyor. Hoca henüz eklenmedi.', covered: [], missing: [], persuaded: false }
}
