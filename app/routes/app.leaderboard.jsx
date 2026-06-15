
import { data, useLoaderData, Link } from "react-router";
import prisma from "../db.server";

export async function loader({ request }) {
  const url = new URL(request.url);

  const page = Number(url.searchParams.get("page")) || 1;
  const limit = 20;
  const skip = (page - 1) * limit;

  const [leaderboardData, totalRecords] = await Promise.all([
    prisma.leaderboardEntry.findMany({
      orderBy: {
        createdAt: "desc",
      },
      skip,
      take: limit,
    }),
    prisma.leaderboardEntry.count(),
  ]);

  const totalPages = Math.ceil(totalRecords / limit);

  return data({
    leaderboardData,
    page,
    totalPages,
  });
}


export default function Leaderboard() {
  const { leaderboardData, page, totalPages } = useLoaderData();

  return (
    <div className="container py-4">

      <div className="card shadow">

        <div className="card-header bg-primary text-white d-flex justify-content-between align-items-center">
          <h3 className="mb-0">Leaderboard Dashboard</h3>

          <span className="badge bg-light text-dark">
            Total Records: {leaderboardData.length}
          </span>
        </div>

        <div className="card-body">

          <div className="table-responsive">

            <table className="table table-striped table-hover table-bordered align-middle">

              <thead className="table-success">

                <tr>
                  <th>#</th>
                  <th>Parent Name</th>
                  <th>City</th>
                  <th>Category</th>
                  <th>Points</th>
                  <th>Created At</th>
                </tr>

              </thead>

              <tbody>

                {leaderboardData?.map((item, index) => (

                  <tr key={item.id}>

                    <td>{(page - 1) * 20 + index + 1}</td>

                    <td>
                     {item.parentName}
                    </td>

                    <td>{item.city}</td>

                    <td>
                      <span className="badge bg-info text-dark">
                        {item.category}
                      </span>
                    </td>

                    <td>
                      <span className="badge bg-success">
                        {item.points}
                      </span>
                    </td>

                    <td>
                      {new Date(item.createdAt).toLocaleString()}
                    </td>

                  </tr>

                ))}

              </tbody>

            </table>

          </div>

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

    </div>
  );
}