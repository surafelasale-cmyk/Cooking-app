export default function SectionHero({
  image,
  alt = "",
  eyebrow,
  title,
  description,
  accentColor = "text-[#D4A373]",
  children,
}) {
  return (
    <section className="relative overflow-hidden rounded-2xl border border-[#2A2A25] bg-[#1A1A17]">
      {image && (
        <>
          <img
            src={image}
            alt={alt}
            className="absolute inset-0 h-full w-full object-cover opacity-50 transition-transform duration-700"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#121210]/95 via-[#121210]/80 to-[#121210]/45" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#121210]/90 via-transparent to-[#121210]/20" />
        </>
      )}
      <div className="relative z-10 p-6 sm:p-8 lg:p-10">
        {eyebrow && (
          <p
            className={`text-[11px] font-semibold uppercase tracking-[0.2em] ${accentColor}`}
          >
            {eyebrow}
          </p>
        )}
        <h1 className="mt-2 font-editorial text-2xl sm:text-3xl lg:text-4xl font-semibold tracking-tight text-[#F4F4F0]">
          {title}
        </h1>
        {description && (
          <p className="mt-2 max-w-2xl text-sm sm:text-base text-[#C9C9BE]">
            {description}
          </p>
        )}
        {children && <div className="mt-5">{children}</div>}
      </div>
    </section>
  );
}
