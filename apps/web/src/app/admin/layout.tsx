export const metadata = {
  title: "Afreqa Operations | Admin Console",
  robots: {
    index: false,
    follow: false,
  },
};

export default function AdminRootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-afreqa-shadow text-afreqa-chrome-high">
      {children}
    </div>
  );
}
