const asyncHandler = require("express-async-handler");
const { getAllStudents, addNewStudent, getStudentDetail, setStudentStatus, updateStudent } = require("./students-service");
const { ApiError } = require("../../utils");

const isValidId = (id) => /^\d+$/.test(id);

const handleGetAllStudents = asyncHandler(async (req, res) => {
    const { name, className, section, roll, page, limit } = req.query;
    const parsedPage = page !== undefined ? parseInt(page, 10) : 1;
    const parsedLimit = limit !== undefined ? parseInt(limit, 10) : 10;
    if (page !== undefined && (isNaN(parsedPage) || parsedPage < 1)) {
        throw new ApiError(400, "Page must be a positive integer");
    }
    if (limit !== undefined && (isNaN(parsedLimit) || parsedLimit < 1 || parsedLimit > 100)) {
        throw new ApiError(400, "Limit must be a positive integer between 1 and 100");
    }
    const students = await getAllStudents({
        name,
        className,
        section,
        roll,
        page: parsedPage,
        limit: parsedLimit,
    });

    res.status(200).json(students);
});

const handleAddStudent = asyncHandler(async (req, res) => {
    const payload = req.body;

    if (!payload || Object.keys(payload).length === 0) {
        throw new ApiError(400, "Request body is required");
    }
    if (!payload.name || typeof payload.name !== "string" || !payload.name.trim()) {
        throw new ApiError(400, "Name is required");
    }
    if (!payload.email || typeof payload.email !== "string" || !/^\S+@\S+\.\S+$/.test(payload.email)) {
        throw new ApiError(400, "A valid email is required");
    }

    const result = await addNewStudent(payload);
    res.status(200).json(result);
});

const handleUpdateStudent = asyncHandler(async (req, res) => {
    const { id } = req.params;

    if (!isValidId(id)) {
        throw new ApiError(400, "Invalid student id");
    }
    if (!req.body || Object.keys(req.body).length === 0) {
        throw new ApiError(400, "Request body is required");
    }

    const payload = { ...req.body, id };
    const result = await updateStudent(payload)
    res.status(200).json(result);
});

const handleGetStudentDetail = asyncHandler(async (req, res) => {
    const { id } = req.params;

    if (!isValidId(id)) {
        throw new ApiError(400, "Invalid student id");
    }

    const student = await getStudentDetail(id);
    res.status(200).json(student)
});

const handleStudentStatus = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { status } = req.body;
    const reviewerId = req.user?.id;

    if (!isValidId(id)) {
        throw new ApiError(400, "Invalid student id");
    }

    if (typeof status !== "boolean") {
        throw new ApiError(400, "Status must be a boolean value");
    }

    if (!reviewerId) {
        throw new ApiError(401, "Unable to identify reviewer. Please log in again.");
    }

    const result = await setStudentStatus({ userId: id, reviewerId, status });
    res.status(200).json(result)
});

module.exports = {
    handleGetAllStudents,
    handleGetStudentDetail,
    handleAddStudent,
    handleStudentStatus,
    handleUpdateStudent,
};
