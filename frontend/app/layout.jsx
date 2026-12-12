export const metadata = {
  title: "Test Form",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body style={{ fontFamily: "sans-serif", maxWidth: 480, margin: "3rem auto" }}>
        {children}
      </body>
    </html>
  );
}
