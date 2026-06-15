import fs from "fs";
import path from "path";
import csv from "csv-parser";
import prisma from "../db.server";
import { Form, useActionData, useLoaderData, useSubmit, useNavigation, Link } from "react-router";
import { useEffect, useState } from "react";
import { writeFile } from "fs/promises";
import Swal from "sweetalert2";




export async function loader({ request }) {

    const url = new URL(request.url);

    const page = Number(url.searchParams.get("page")) || 1;

    const limit = 10;

    const skip = (page - 1) * limit;

    const [vaccines, total] = await Promise.all([

        prisma.vaccineSchedule.findMany({
            skip,
            take: limit,
            orderBy: {
                id: "asc",
            },
        }),

        prisma.vaccineSchedule.count(),

    ]);

    return {
        vaccines,
        page,
        totalPages: Math.ceil(total / limit),
    };
}




export async function action({ request }) {

    const formData = await request.formData();


    // Delete all data
    const actionType = formData.get("_action");

    if (actionType === "deleteAll") {
        const result = await prisma.vaccineSchedule.deleteMany({});

        return {
            success: true,
            action: "deleteAll",
            deleted: result.count,
            message: `Deleted ${result.count} records.`,
        };
    }


    // indiviusal record delete
    if (actionType === "delete") {
        const id = Number(formData.get("id"));

        await prisma.vaccineSchedule.delete({
            where: { id },
        });

        return {
            success: true,
            action: "delete",
            message: "Record deleted successfully",
        };
    }


   // update record
    if (formData.get("_action") === "update") {
    await prisma.vaccineSchedule.update({
        where: {
        id: Number(formData.get("id")),
        },
        data: {
        category: formData.get("category"),
        vaccineName: formData.get("vaccineName"),
        dueDays: Number(formData.get("dueDays")),
        },
    });

    return {
        success: true,
        action: "update",
        message: "Record updated successfully.",
    };
    }



    // csv import
    const file = formData.get("csv");

    if (!file || file.size === 0) {
        return {
            success: false,
            message: "Please select a CSV file.",
        };
    }

    const bytes = Buffer.from(await file.arrayBuffer());

    const uploadDir = path.join(process.cwd(), "uploads");

    if (!fs.existsSync(uploadDir)) {
        fs.mkdirSync(uploadDir);
    }

    const filePath = path.join(uploadDir, file.name);

    await writeFile(filePath, bytes);

    const records = [];

    await new Promise((resolve, reject) => {
        fs.createReadStream(filePath)
            .pipe(csv())
            .on("data", (row) => {
                records.push({
                    category: row["category"] || "",
                    vaccineName: row["vaccine_name"] || "",
                    dueDays: row["due_days"]
                        ? Number(row["due_days"])
                        : 0,
                });
            })
            .on("end", resolve)
            .on("error", reject);
    });

    // Insert all records
    for (const item of records) {
        await prisma.vaccineSchedule.create({
            data: item,
        });
    }

    return {
        success: true,
        action: "import",
        inserted: records.length,
    };



}


export default function VaccineSchedule() {

    const actionData = useActionData();

    const { vaccines, page, totalPages } = useLoaderData();

    const [showAlert, setShowAlert] = useState(false);

    useEffect(() => {

        if (actionData?.success) {

            setShowAlert(true);

            const timer = setTimeout(() => {

                setShowAlert(false);

            }, 5000);

            return () => clearTimeout(timer);

        }

    }, [actionData]);



    // loading state for form submission
    const navigation = useNavigation();
    const isSubmitting =
        navigation.state === "submitting";


    // For all data deletion
    const submit = useSubmit();
    const handleDeleteAll = async () => {
        const result = await Swal.fire({
            title: "Delete All Records?",
            text: "This action cannot be undone.",
            icon: "warning",
            showCancelButton: true,
            confirmButtonColor: "#dc3545",
            cancelButtonColor: "#6c757d",
            confirmButtonText: "Yes, Delete All",
        });

        if (result.isConfirmed) {
            const formData = new FormData();
            formData.append("_action", "deleteAll");

            submit(formData, {
                method: "post",
            });
        }
    };



    // For individual record deletion
    const handleDelete = async (id) => {
        const result = await Swal.fire({
            title: "Delete Record?",
            text: "This Vaccine Schedule will be permanently deleted.",
            icon: "warning",
            showCancelButton: true,
            confirmButtonColor: "#dc3545",
            confirmButtonText: "Delete",
        });

        if (result.isConfirmed) {
            const formData = new FormData();

            formData.append("_action", "delete");
            formData.append("id", id);

            submit(formData, {
                method: "post",
            });
        }
    };


    // edit modal state and handlers
    const [showEditModal, setShowEditModal] = useState(false);
    const [editData, setEditData] = useState(null);

    const handleEdit = (item) => {
        setEditData(item);
        setShowEditModal(true);
    };

    const closeEditModal = () => {
        setShowEditModal(false);
        setEditData(null);
    };
     useEffect(() => {
     if (actionData?.action === "update" && actionData?.success) {
      closeEditModal();
     }
    }, [actionData]);



    return (
        <div className="container py-4">

            <div className="card shadow-sm border-0 mb-4">

                <div className="card-header bg-primary text-white py-3">
                    <h4 className="mb-0">
                        <i className="fas fa-file-csv me-2"></i>
                        Import Vaccine Schedule CSV
                    </h4>
                </div>

                <div className="card-body">

                    <Form method="post" encType="multipart/form-data">

                        <div className="row align-items-end g-3">

                            <div className="col-lg-8">
                                <label className="form-label fw-bold">
                                    Select CSV File
                                </label>

                                <input
                                    type="file"
                                    name="csv"
                                    className="form-control form-control-lg"
                                    accept=".csv"
                                    required
                                />
                            </div>

                            <div className="col-lg-4">
                                <button
                                    className="btn btn-success btn-lg w-100"
                                    type="submit"
                                    disabled={isSubmitting}
                                >
                                    {isSubmitting ? (
                                        <>
                                            <span
                                                className="spinner-border spinner-border-sm me-2"
                                                role="status"
                                            ></span>
                                            Importing...
                                        </>
                                    ) : (
                                        <>
                                            <i className="fas fa-cloud-upload-alt me-2"></i>
                                            Upload & Import
                                        </>
                                    )}
                                </button>
                            </div>

                        </div>

                    </Form>


                    {showAlert && actionData?.action === "import" && (
                        <div className="alert alert-success d-flex align-items-center mt-4 mb-0">
                            <i className="fas fa-check-circle me-3 fs-4"></i>

                            <div>
                                <strong>Import Successful!</strong>
                                <br />
                                <small>
                                    {actionData.inserted} records have been imported into the database.
                                </small>
                            </div>
                        </div>
                    )}


                    {showAlert && actionData?.action === "delete" && (
                        <div className="alert alert-danger mt-4">
                            <i className="fas fa-trash me-2"></i>
                            {actionData.message}
                        </div>
                    )}

                    {showAlert && actionData?.action === "deleteAll" && (
                        <div className="alert alert-danger mt-4">
                            <i className="fas fa-trash me-2"></i>
                            {actionData.message}
                        </div>
                    )}

                    {showAlert && actionData?.action === "update" && (
                       <div className="alert alert-success d-flex align-items-center mt-4">
                        <i className="fas fa-check-circle me-3 fs-4 text-success"></i>
                            {actionData.message}
                        </div>
                    )}


                </div>

            </div>

            <div className="card shadow">

                <div className="card-header d-flex justify-content-between align-items-center py-3">
                    <div>
                        <h4 className="mb-0">Vaccine Schedule</h4>
                    </div>

                    <button
                        type="button"
                        className="btn btn-outline-danger"
                        onClick={handleDeleteAll}
                    >
                        <i className="fas fa-database me-2"></i>
                        Delete All Data
                    </button>
                </div>

                <div className="card-body p-0">

                    <table className="table table-bordered table-striped mb-0">

                        <thead className="table-primary">

                            <tr>
                                <th>#</th>
                                <th>Category</th>
                                <th>Vaccine Name</th>
                                <th>Due Days</th>
                                <th width="180">Action</th>
                            </tr>

                        </thead>

                        <tbody>

                            {vaccines.map((item, index) => (

                                <tr key={item.id}>

                                    <td>{index + 1}</td>
                                    <td>{item.category}</td>
                                    <td>{item.vaccineName}</td>
                                    <td>{item.dueDays}</td>
                                    <td>
                                        <div className="d-flex gap-2">

                                            <button
                                                type="button"
                                                className="btn btn-sm btn-outline-primary"
                                                onClick={() => handleEdit(item)}
                                            >
                                                <i className="fas fa-pen-to-square me-1"></i>
                                                Edit
                                            </button>

                                            <button
                                                type="button"
                                                className="btn btn-sm btn-danger"
                                                onClick={() => handleDelete(item.id)}
                                            >
                                                <i className="fas fa-trash me-1"></i>
                                                Delete
                                            </button>

                                        </div>
                                    </td>

                                </tr>

                            ))}

                        </tbody>

                    </table>

                </div>

            </div>

            <nav className="mt-4">
                <ul className="pagination justify-content-center">

                    <li className={`page-item ${page === 1 ? "disabled" : ""}`}>
                        <Link className="page-link" to={`?page=${page - 1}`}>
                            Previous
                        </Link>
                    </li>

                    <li className="page-item active">
                        <span className="page-link">{page}</span>
                    </li>

                    <li className={`page-item ${page === totalPages ? "disabled" : ""}`}>
                        <Link className="page-link" to={`?page=${page + 1}`}>
                            Next
                        </Link>
                    </li>

                </ul>
            </nav>


            {showEditModal && editData && (
                <div
                    className="modal fade show"
                    style={{
                        display: "block",
                        background: "rgba(0,0,0,.5)",
                    }}
                >
                    <div className="modal-dialog modal-lg modal-dialog-scrollable">
                        <div className="modal-content">

                            <Form method="post">

                                <div className="modal-header bg-primary text-white">
                                    <h5 className="modal-title">
                                        <i className="fas fa-syringe me-2"></i>
                                        Edit Vaccine Schedule
                                    </h5>

                                    <button
                                        type="button"
                                        className="btn-close btn-close-white"
                                        onClick={closeEditModal}
                                    ></button>
                                </div>

                                <div className="modal-body">

                                    <input
                                        type="hidden"
                                        name="_action"
                                        value="update"
                                    />

                                    <input
                                        type="hidden"
                                        name="id"
                                        value={editData.id}
                                    />

                                    <div className="mb-3">
                                        <label className="form-label fw-bold">
                                            Category
                                        </label>

                                        <input
                                            type="text"
                                            name="category"
                                            className="form-control"
                                            defaultValue={editData.category}
                                        />
                                    </div>

                                    <div className="mb-3">
                                        <label className="form-label fw-bold">
                                            Vaccine Name
                                        </label>

                                        <input
                                            type="text"
                                            name="vaccineName"
                                            className="form-control"
                                            defaultValue={editData.vaccineName}
                                        />
                                    </div>

                                    <div className="mb-3">
                                        <label className="form-label fw-bold">
                                            Due Days
                                        </label>

                                        <input
                                            type="number"
                                            name="dueDays"
                                            className="form-control"
                                            defaultValue={editData.dueDays}
                                        />
                                    </div>

                                </div>

                                <div className="modal-footer">

                                    <button
                                        type="button"
                                        className="btn btn-secondary"
                                        onClick={closeEditModal}
                                    >
                                        Close
                                    </button>

                                    <button
                                        type="submit"
                                        className="btn btn-primary"
                                    >
                                        <i className="fas fa-save me-2"></i>
                                        Update Record
                                    </button>

                                </div>

                            </Form>

                        </div>
                    </div>
                </div>
            )}

        </div>
    );

}

