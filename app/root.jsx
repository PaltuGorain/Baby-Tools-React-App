import { Links, Meta, Outlet, Scripts, ScrollRestoration } from "react-router";


import bootstrapStyles from "bootstrap/dist/css/bootstrap.min.css?url";
import fontAwesomeStyles from "@fortawesome/fontawesome-free/css/all.min.css?url";
import sweetAlertStyles from "sweetalert2/dist/sweetalert2.min.css?url";

export const links = () => [
  { rel: "stylesheet", href: bootstrapStyles },
  { rel: "stylesheet", href: fontAwesomeStyles },
  { rel: "stylesheet", href: sweetAlertStyles },
];


export default function App() {
  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width,initial-scale=1" />
        <link rel="preconnect" href="https://cdn.shopify.com/" />
        <link
          rel="stylesheet"
          href="https://cdn.shopify.com/static/fonts/inter/v4/styles.css"
        />
        <Meta />
        <Links />
      </head>
      <body>
        <Outlet />
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}
