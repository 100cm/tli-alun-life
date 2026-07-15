import { ITEMS } from '../content/items'
import type { EquipSlot } from '../types'
import { useGameStore } from '../store/gameStore'

const SLOTS: { id: EquipSlot; label: string }[] = [
  { id: 'watch', label: '表' },
  { id: 'clothes', label: '衣' },
  { id: 'shoes', label: '鞋' },
  { id: 'accessory', label: '饰' },
  { id: 'phone', label: '机' },
]

export function EquipmentRail({ className = '' }: { className?: string }) {
  const state = useGameStore((s) => s.state)!
  const equip = useGameStore((s) => s.equip)

  return (
    <aside className={`panel side-panel ${className}`}>
      <h3>装备</h3>
      <div className="equip-list">
        {SLOTS.map((slot) => {
          const id = state.inventory.equipment[slot.id]
          const name = id ? ITEMS[id]?.name ?? id : '空'
          const owned = state.inventory.ownedItemIds.filter(
            (oid) => ITEMS[oid]?.slot === slot.id,
          )
          return (
            <div key={slot.id} className="slot-row">
              <span className="slot-name">{slot.label}</span>
              <span style={{ flex: 1 }}>{name}</span>
              {owned.length > 1 && (
                <select
                  value={id ?? ''}
                  onChange={(e) =>
                    equip(slot.id, e.target.value ? e.target.value : null)
                  }
                  style={{
                    background: '#0c121a',
                    color: 'var(--text)',
                    border: '1px solid var(--border)',
                    borderRadius: 8,
                    maxWidth: 100,
                  }}
                >
                  {owned.map((oid) => (
                    <option key={oid} value={oid}>
                      {ITEMS[oid]?.name}
                    </option>
                  ))}
                </select>
              )}
            </div>
          )
        })}
      </div>
      <p style={{ color: 'var(--muted)', fontSize: '0.8rem', marginTop: 12 }}>
        去「购物」购买装备，加成体现在魅力/体面/收入上。
      </p>
    </aside>
  )
}
