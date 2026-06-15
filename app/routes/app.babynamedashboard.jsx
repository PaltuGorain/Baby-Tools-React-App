import fs from "fs";
import path from "path";
import csv from "csv-parser";
import prisma from "../db.server";
import { Form, useActionData, useLoaderData, useSubmit, useNavigation, Link } from "react-router";
import { useEffect, useState } from "react";
import { writeFile } from "fs/promises";
import Swal from "sweetalert2";
import Index from "./app._index";





export async function action({ request }) {
  const formData = await request.formData();


  // Delete all data
  const actionType = formData.get("_action");

  if (actionType === "deleteAll") {
    const result = await prisma.babyName.deleteMany({});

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

    await prisma.babyName.delete({
      where: { id },
    });

    return {
      success: true,
      action: "delete",
      message: "Record deleted successfully",
    };
  }


  // indiviusal record edit and update
  if (actionType === "update") {

    await prisma.babyName.update({
      where: {
        id: Number(formData.get("id")),
      },

      data: {
        nameId: formData.get("nameId")
          ? Number(formData.get("nameId"))
          : null,

        name: formData.get("name") || "",

        gender: formData.get("gender") || null,

        startingAlphabet:
          formData.get("startingAlphabet") || null,

        nameLength: formData.get("nameLength")
          ? Number(formData.get("nameLength"))
          : null,

        meaning: formData.get("meaning") || null,

        origin: formData.get("origin") || null,

        religion: formData.get("religion") || null,

        modernTraditionalClassification:
          formData.get("modernTraditionalClassification") || null,

        numerologyNumber:
          formData.get("numerologyNumber")
            ? Number(formData.get("numerologyNumber"))
            : null,

        alternateSpellings:
          formData.get("alternateSpellings") || null,

        sourceMethod:
          formData.get("sourceMethod") || null,

        dataQuality:
          formData.get("dataQuality") || null,

        reviewNotes:
          formData.get("reviewNotes") || null,

        slug: formData.get("slug") || null,

        slug2: formData.get("slug2") || null,

        slug3: formData.get("slug3") || null,
      },
    });

    return {
      success: true,
      action: "update",
      message: "Baby name updated successfully.",
    };
  }



  // csv upload and import logic
  const file = formData.get("csv");

  if (!file || file.size === 0) {
    return { success: false, message: "Please select a CSV file." };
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
          nameId: row["Name ID"] ? Number(row["Name ID"]) : null,
          name: row["Name"] || "",
          gender: row["Gender"] || "",
          startingAlphabet: row["Starting Alphabet"] || "",
          nameLength: row["Name Length"] ? Number(row["Name Length"]) : null,
          meaning: row["Meaning"] || "",
          origin: row["Origin / Language"] || "",
          religion: row["Religion / Cultural Association"] || "",
          modernTraditionalClassification:
            row["Modern / Traditional Classification"] || "",
          numerologyNumber: row["Numerology Number"]
            ? Number(row["Numerology Number"])
            : null,
          alternateSpellings: row["Alternate Spellings"] || "",
          sourceMethod: row["Source / Method"] || "",
          dataQuality: row["Data Quality"] || "",
          reviewNotes: row["Review Notes"] || "",
          slug: row["Slug"] || null,
          slug2: row["Slug2"] || "",
          slug3: row["Slug3"] || "",
        });
      })
      .on("end", resolve)
      .on("error", reject);
  });

  const batchSize = 500;

  for (const item of records) {
    await prisma.babyName.upsert({
      where: {
        name: item.name, // name must be UNIQUE in Prisma schema
      },
      update: {
        nameId: item.nameId,
        gender: item.gender,
        startingAlphabet: item.startingAlphabet,
        nameLength: item.nameLength,
        meaning: item.meaning,
        origin: item.origin,
        religion: item.religion,
        modernTraditionalClassification:
          item.modernTraditionalClassification,
        numerologyNumber: item.numerologyNumber,
        alternateSpellings: item.alternateSpellings,
        sourceMethod: item.sourceMethod,
        dataQuality: item.dataQuality,
        reviewNotes: item.reviewNotes,
        slug: item.slug,
        slug2: item.slug2,
        slug3: item.slug3,
      },
      create: item,
    });
  }

  return {
    success: true,
    action: "import",
    inserted: records.length,
  };
}





export async function loader({ request }) {
  const url = new URL(request.url);

  const page = Number(url.searchParams.get("page")) || 1;
  const limit = 20;

  const skip = (page - 1) * limit;

  const [babyNames, total] = await Promise.all([
    prisma.babyName.findMany({
      skip,
      take: limit,
      orderBy: {
        id: "asc",
      },
    }),
    prisma.babyName.count(),
  ]);

  return {
    babyNames,
    page,
    totalPages: Math.ceil(total / limit),
  };
}




// component
export default function BabyNameDashboard() {
  const actionData = useActionData();
  const { babyNames, page, totalPages } = useLoaderData();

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


  // Show loading state during form submission or page navigation
  const navigation = useNavigation();
  const isUploading =
    navigation.state === "submitting" ||
    navigation.state === "loading";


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
      text: "This baby name will be permanently deleted.",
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



  // edit 
  const [editData, setEditData] = useState(null);
  const [showEditModal, setShowEditModal] = useState(false);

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
      <div className="top-wrapper">
        <div className="card shadow-sm border-0 mb-4">
          <div className="card-header bg-primary text-white py-3">
            <h4 className="mb-1">📁 Import Baby Names CSV</h4>
          </div>

          <div className="card-body p-4">

            <Form method="post" encType="multipart/form-data">

              <div className="row g-4 align-items-end">

                <div className="col-lg-8">

                  <label className="form-label fw-bold text-secondary">
                    <i className="fas fa-file-csv text-success me-2"></i>
                    Upload CSV File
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
                    type="submit"
                    className="btn btn-success btn-lg w-100 shadow-sm"
                    disabled={isUploading}
                  >
                    {isUploading ? (
                      <>
                        <span
                          className="spinner-border spinner-border-sm me-2"
                          role="status"
                        ></span>
                        Importing Data...
                      </>
                    ) : (
                      <>
                        <i className="fas fa-cloud-upload-alt me-2"></i>
                        Upload & Import Data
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
      </div>


      <div className="card shadow mt-4">

        <div className="card-header d-flex justify-content-between align-items-center py-3">
          <div>
            <h4 className="mb-0 fw-bold">Baby Names</h4>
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

          <table className="table table-striped table-bordered mb-0">

            <thead className="table-success">

              <tr>
                <th>ID</th>
                <th>Name</th>
                <th>Gender</th>
                <th>Origin</th>
                <th>Religion</th>
                <th>Numerology</th>
                <th width="180">Actions</th>
              </tr>

            </thead>

            <tbody>

              {babyNames.map((item, index) => (
                <tr key={item.id}>
                  <td>{index + 1}</td>
                  <td>{item.name}</td>
                  <td>{item.gender}</td>
                  <td>{item.origin}</td>
                  <td>{item.religion}</td>
                  <td>{item.numerologyNumber}</td>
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

      {/* Pagination */}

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




      {/* edit popup */}
      {showEditModal && editData && (
        <div
          className="modal fade show"
          style={{ display: "block", backgroundColor: "rgba(0,0,0,0.5)" }}
        >
          <div className="modal-dialog modal-xl modal-dialog-scrollable">
            <div className="modal-content">

              <Form method="post">

                <div className="modal-header bg-primary text-white border-0">
                  <div>
                    <h5 className="modal-title fw-bold mb-1">
                      <i className="fas fa-edit me-2"></i>
                      Edit Baby Name - {editData.name}
                    </h5>
                  </div>

                  <button
                    type="button"
                    className="btn-close btn-close-white"
                    onClick={closeEditModal}
                  ></button>
                </div>

                <div className="modal-body" style={{
                  maxHeight: "70vh",
                  overflowY: "auto"
                }}>

                  <input type="hidden" name="_action" value="update" />
                  <input type="hidden" name="id" value={editData.id} />

                  <div className="row g-3">

                    <div className="col-md-6">
                      <label className="form-label">Name ID</label>
                      <input
                        type="number"
                        name="nameId"
                        className="form-control"
                        defaultValue={editData?.nameId}
                      />
                    </div>

                    <div className="col-md-6">
                      <label className="form-label">Name</label>
                      <input
                        type="text"
                        name="name"
                        className="form-control"
                        defaultValue={editData?.name}
                      />
                    </div>

                    <div className="col-md-6">
                      <label className="form-label">Gender</label>
                      <input
                        type="text"
                        name="gender"
                        className="form-control"
                        defaultValue={editData?.gender}
                      />
                    </div>

                    <div className="col-md-6">
                      <label className="form-label">Starting Alphabet</label>
                      <input
                        type="text"
                        name="startingAlphabet"
                        className="form-control"
                        defaultValue={editData?.startingAlphabet}
                      />
                    </div>

                    <div className="col-md-6">
                      <label className="form-label">Name Length</label>
                      <input
                        type="number"
                        name="nameLength"
                        className="form-control"
                        defaultValue={editData?.nameLength}
                      />
                    </div>

                    <div className="col-md-6">
                      <label className="form-label">Numerology Number</label>
                      <input
                        type="number"
                        name="numerologyNumber"
                        className="form-control"
                        defaultValue={editData?.numerologyNumber}
                      />
                    </div>

                    <div className="col-12">
                      <label className="form-label">Meaning</label>
                      <textarea
                        name="meaning"
                        rows="3"
                        className="form-control"
                        defaultValue={editData?.meaning}
                      />
                    </div>

                    <div className="col-md-6">
                      <label className="form-label">Origin</label>
                      <input
                        type="text"
                        name="origin"
                        className="form-control"
                        defaultValue={editData?.origin}
                      />
                    </div>

                    <div className="col-md-6">
                      <label className="form-label">Religion</label>
                      <input
                        type="text"
                        name="religion"
                        className="form-control"
                        defaultValue={editData?.religion}
                      />
                    </div>

                    <div className="col-md-6">
                      <label className="form-label">
                        Modern / Traditional Classification
                      </label>
                      <input
                        type="text"
                        name="modernTraditionalClassification"
                        className="form-control"
                        defaultValue={editData?.modernTraditionalClassification}
                      />
                    </div>

                    <div className="col-md-6">
                      <label className="form-label">Data Quality</label>
                      <input
                        type="text"
                        name="dataQuality"
                        className="form-control"
                        defaultValue={editData?.dataQuality}
                      />
                    </div>

                    <div className="col-12">
                      <label className="form-label">Alternate Spellings</label>
                      <textarea
                        name="alternateSpellings"
                        rows="2"
                        className="form-control"
                        defaultValue={editData?.alternateSpellings}
                      />
                    </div>

                    <div className="col-12">
                      <label className="form-label">Source Method</label>
                      <textarea
                        name="sourceMethod"
                        rows="2"
                        className="form-control"
                        defaultValue={editData?.sourceMethod}
                      />
                    </div>

                    <div className="col-12">
                      <label className="form-label">Review Notes</label>
                      <textarea
                        name="reviewNotes"
                        rows="2"
                        className="form-control"
                        defaultValue={editData?.reviewNotes}
                      />
                    </div>

                    <div className="col-md-4">
                      <label className="form-label">Slug</label>
                      <input
                        type="text"
                        name="slug"
                        className="form-control"
                        defaultValue={editData?.slug}
                      />
                    </div>

                    <div className="col-md-4">
                      <label className="form-label">Slug 2</label>
                      <input
                        type="text"
                        name="slug2"
                        className="form-control"
                        defaultValue={editData?.slug2}
                      />
                    </div>

                    <div className="col-md-4">
                      <label className="form-label">Slug 3</label>
                      <input
                        type="text"
                        name="slug3"
                        className="form-control"
                        defaultValue={editData?.slug3}
                      />
                    </div>

                  </div>
                </div>

                <div className="modal-footer">

                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={closeEditModal}
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    className="btn btn-primary"
                  >
                    <i className="fas fa-save me-2"></i>
                    Save Changes
                  </button>

                </div>

              </Form>

            </div>
          </div>
        </div>
      )}


      {/* Container end */}
    </div>





  );
}



