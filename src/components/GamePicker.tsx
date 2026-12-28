import { CaretDown, X } from '@phosphor-icons/react'
import { useRef } from 'react'
import type { Game } from '../lib/games'
import { GAMES } from '../lib/games'

export function GamePicker({ game, onChange }: { game: Game; onChange: (game: Game) => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const close = () => dialog.current?.close()

  return (
    <>
      <button className="picker" type="button" onClick={() => dialog.current?.showModal()} aria-haspopup="dialog" aria-label={`Loteria: ${game.name}. Trocar`}>
        <span className="dot" /> {game.name} <CaretDown size={18} weight="bold" />
      </button>
      <dialog ref={dialog} className="sheet" aria-labelledby="picker-title" onClick={(event) => { if (event.target === event.currentTarget) close() }}>
        <div className="sheet__body">
          <header>
            <h2 id="picker-title">Escolha a loteria</h2>
            <button className="icon-button" type="button" onClick={close} aria-label="Fechar"><X size={20} weight="bold" /></button>
          </header>
          <ul>
            {GAMES.map((item) => (
              <li key={item.id}>
                <button type="button" aria-current={item.id === game.id || undefined} style={{ '--game': item.color } as React.CSSProperties}
                  onClick={() => { close(); onChange(item) }}>
                  <span className="dot" /> {item.name}
                </button>
              </li>
            ))}
          </ul>
        </div>
      </dialog>
    </>
  )
}
