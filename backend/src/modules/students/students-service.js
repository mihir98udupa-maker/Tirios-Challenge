const { ApiError, sendAccountVerificationEmail } = require("../../utils");
const { findAllStudents, findStudentDetail, findStudentToSetStatus, addOrUpdateStudent } = require("./students-repository");
const { findUserById } = require("../../shared/repository");

const checkStudentId = async (id) => {
    const isStudentFound = await findUserById(id);
    if (!isStudentFound) {
        throw new ApiError(404, "Student not found");
    }
}

const getAllStudents = async (payload) => {
    const {students, totalRecords} = await findAllStudents(payload);
    if (students.length <= 0) {
        throw new ApiError(404, "No students found matching the given criteria");
    }

    const { page = 1, limit = 10 } = payload;

    return {
        data: students,
        pagination: {
            page: Number(page),
            limit: Number(limit),
            totalRecords,
            totalPages: Math.ceil(totalRecords / limit),
        },
    };
}

const getStudentDetail = async (id) => {
    await checkStudentId(id);

    const student = await findStudentDetail(id);
    if (!student) {
        throw new ApiError(404, "Student not found");
    }

    return student;
}

const addNewStudent = async (payload) => {
    const ADD_STUDENT_AND_EMAIL_SEND_SUCCESS = "Student added and verification email sent successfully.";
    const ADD_STUDENT_AND_BUT_EMAIL_SEND_FAIL = "Student added, but failed to send verification email.";
    const result = await addOrUpdateStudent(payload);
    if (!result || !result.status) {
        throw new ApiError(500, result?.message || "Unable to add student");
    }

    try {
        await sendAccountVerificationEmail({ userId: result.userId, userEmail: payload.email });
        return { message: ADD_STUDENT_AND_EMAIL_SEND_SUCCESS };
    } catch (error) {
        // Student was already created successfully — don't fail the whole request over email
        return { message: ADD_STUDENT_AND_BUT_EMAIL_SEND_FAIL };
    }
}

const updateStudent = async (payload) => {
    await checkStudentId(payload.id);

    const result = await addOrUpdateStudent(payload);
    if (!result || !result.status) {
        throw new ApiError(500, result?.message || "Unable to update student");
    }

    return { message: result.message };
}

const setStudentStatus = async ({ userId, reviewerId, status }) => {
    await checkStudentId(userId);

    const affectedRow = await findStudentToSetStatus({ userId, reviewerId, status });
    if (affectedRow <= 0) {
        throw new ApiError(500, "Unable to disable student");
    }

    return { message: "Student status changed successfully" };
}

module.exports = {
    getAllStudents,
    getStudentDetail,
    addNewStudent,
    setStudentStatus,
    updateStudent,
};
