/** Экран загрузки и ошибки соединения с сервером. */
export default function Splash({ error }: { error?: string }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-ink px-6 text-center text-white">
      <div>
        <p className="font-display text-[22px] font-bold">
          OW<span className="text-lime">TOYS</span>
        </p>
        {error ? (
          <>
            <p className="mt-3 max-w-sm text-[13px] leading-relaxed text-white/70">
              Не удалось связаться с сервером: {error}
            </p>
            <button
              onClick={() => window.location.reload()}
              className="mt-4 border border-lime px-4 py-2 text-[12.5px] font-bold text-lime"
            >
              Повторить
            </button>
          </>
        ) : (
          <p className="mt-3 text-[13px] text-white/60">Загружаем витрину…</p>
        )}
      </div>
    </div>
  )
}
