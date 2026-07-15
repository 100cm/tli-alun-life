import {
  formatItemBonusLines,
  ITEMS,
  SHOP_ASSET_IDS,
  SHOP_CONSUMABLE_IDS,
  SHOP_EQUIP_IDS,
} from '../content/items'
import { formatMoney } from '../game/formulas'
import { useGameStore } from '../store/gameStore'

const SLOT_LABEL: Record<string, string> = {
  watch: '手表',
  clothes: '衣服',
  shoes: '鞋子',
  accessory: '饰品',
  phone: '手机',
}

export function ShopModal() {
  const state = useGameStore((s) => s.state)
  const closeShopModal = useGameStore((s) => s.closeShopModal)
  const purchase = useGameStore((s) => s.purchase)
  if (!state || state.phase !== 'shop') return null

  return (
    <div className="modal-backdrop" onClick={closeShopModal}>
      <div className="modal wide" onClick={(e) => e.stopPropagation()}>
        <div className="modal-body">
          <h2>购物</h2>
          <p>现金 {formatMoney(state.player.money)}</p>
          <h3 style={{ color: 'var(--muted)', fontSize: '0.9rem' }}>装备</h3>
          <div className="shop-grid">
            {SHOP_EQUIP_IDS.map((id) => {
              const item = ITEMS[id]
              const owned = state.inventory.ownedItemIds.includes(id)
              const bonuses = formatItemBonusLines(item)
              const equipped = item.slot
                ? state.inventory.equipment[item.slot] === id
                : false
              return (
                <div key={id} className="shop-card">
                  <strong>{item.name}</strong>
                  {item.slot && (
                    <span className="shop-slot">
                      {SLOT_LABEL[item.slot] ?? item.slot}
                      {equipped ? ' · 穿着中' : ''}
                    </span>
                  )}
                  <span className="price">
                    {owned ? '已拥有' : formatMoney(item.price)}
                  </span>
                  {item.description && (
                    <span className="shop-desc">{item.description}</span>
                  )}
                  {bonuses.length > 0 ? (
                    <ul className="shop-bonuses">
                      {bonuses.map((line) => (
                        <li key={line}>{line}</li>
                      ))}
                    </ul>
                  ) : (
                    <span className="shop-desc">无属性加成</span>
                  )}
                  <button
                    disabled={!owned && state.player.money < item.price}
                    onClick={() => purchase(id)}
                  >
                    {owned ? (equipped ? '已装备' : '装备') : '购买并装备'}
                  </button>
                </div>
              )
            })}
          </div>
          <h3 style={{ color: 'var(--muted)', fontSize: '0.9rem', marginTop: 12 }}>
            资产
          </h3>
          <div className="shop-grid">
            {SHOP_ASSET_IDS.map((id) => {
              const item = ITEMS[id]
              const has =
                (id === 'house_small' &&
                  state.inventory.assets.house === 'house_small') ||
                (id === 'car_used' && state.inventory.assets.car === 'car_used')
              const bonuses = formatItemBonusLines(item)
              return (
                <div key={id} className="shop-card">
                  <strong>{item.name}</strong>
                  <span className="price">
                    {has ? '已拥有' : formatMoney(item.price)}
                  </span>
                  {item.description && (
                    <span className="shop-desc">{item.description}</span>
                  )}
                  {bonuses.length > 0 && (
                    <ul className="shop-bonuses">
                      {bonuses.map((line) => (
                        <li key={line}>{line}</li>
                      ))}
                    </ul>
                  )}
                  <button
                    disabled={has || state.player.money < item.price}
                    onClick={() => purchase(id)}
                  >
                    {has ? '已拥有' : '购买'}
                  </button>
                </div>
              )
            })}
          </div>

          <h3 style={{ color: 'var(--muted)', fontSize: '0.9rem', marginTop: 12 }}>
            解压道具（购买即用）
          </h3>
          <div className="shop-grid">
            {SHOP_CONSUMABLE_IDS.map((id) => {
              const item = ITEMS[id]
              const bonuses = formatItemBonusLines(item)
              return (
                <div key={id} className="shop-card">
                  <strong>{item.name}</strong>
                  <span className="shop-slot">消耗品</span>
                  <span className="price">{formatMoney(item.price)}</span>
                  {item.description && (
                    <span className="shop-desc">{item.description}</span>
                  )}
                  {bonuses.length > 0 && (
                    <ul className="shop-bonuses">
                      {bonuses.map((line) => (
                        <li key={line}>{line}</li>
                      ))}
                    </ul>
                  )}
                  <button
                    disabled={state.player.money < item.price}
                    onClick={() => purchase(id)}
                  >
                    购买并使用
                  </button>
                </div>
              )
            })}
          </div>
        </div>
        <div className="modal-actions">
          <button className="primary" onClick={closeShopModal}>
            关闭
          </button>
        </div>
      </div>
    </div>
  )
}
