
import { useEffect, useState } from "react";
import axios from "axios";
import "./App.css";

const API = "http://localhost:8080/api/pantry";
const SHOP_API = "http://localhost:8080/api/shopping";
const WASTE_API = "http://localhost:8080/api/waste";

const initialPantryForm = {
  itemName: "",
  category: "Vegetables",
  quantity: "",
  unit: "kg",
  purchaseDate: "",
  expiryDate: "",
  opened: false
};

const initialShoppingForm = {
  itemName: "",
  quantity: "",
  unit: "pieces"
};

function PantryDashboard({ onLogout, userName }) {
  const [page, setPage] = useState("Dashboard");

  const [items, setItems] = useState([]);
  const [shoppingItems, setShoppingItems] = useState([]);
  const [wasteRecords, setWasteRecords] = useState([]);
  const [wasteLoading, setWasteLoading] = useState(true);

  const [showForm, setShowForm] = useState(false);
  const [editingItem, setEditingItem] = useState(null);

  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");

  const [pantryLoading, setPantryLoading] = useState(true);
  const [shoppingLoading, setShoppingLoading] = useState(true);
  const [error, setError] = useState("");

  const [form, setForm] = useState(initialPantryForm);
  const [shoppingForm, setShoppingForm] = useState(initialShoppingForm);
  const [transferItem, setTransferItem] = useState(null);

  const [transferForm, setTransferForm] = useState({
    category: "Other",
    purchaseDate: new Date().toLocaleDateString("en-CA"),
    expiryDate: ""
  });

  // Load pantry items
  const loadItems = async () => {
    try {
      const response = await axios.get(API);
      setItems(response.data);
      setError("");
    } catch {
      setError("Unable to load pantry items. Check your backend.");
    } finally {
      setPantryLoading(false);
    }
  };

  // Load food waste records
  const loadWasteRecords = async () => {
    try {
      const response = await axios.get(WASTE_API);
      setWasteRecords(response.data);
    } catch {
      setError("Unable to load food waste records.");
    } finally {
      setWasteLoading(false);
    }
  };

  // Load shopping list
  const loadShoppingItems = async () => {
    try {
      const response = await axios.get(SHOP_API);
      setShoppingItems(response.data);
    } catch {
      setError("Unable to load shopping list.");
    } finally {
      setShoppingLoading(false);
    }
  };

  useEffect(() => {
    loadItems();
    loadShoppingItems();
    loadWasteRecords();
  }, []);

  // Pantry form changes
  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: type === "checkbox" ? checked : value
    }));
  };

  // Shopping form changes
  const handleShoppingChange = (e) => {
    const { name, value } = e.target;

    setShoppingForm((previous) => ({
      ...previous,
      [name]: value
    }));
  };

  // Open add pantry form
  const openAddForm = () => {
    setEditingItem(null);
    setForm({ ...initialPantryForm });
    setError("");
    setShowForm(true);
  };

  // Edit pantry item
  const startEdit = (item) => {
    setEditingItem(item);

    setForm({
      itemName: item.itemName || "",
      category: item.category || "Vegetables",
      quantity: item.quantity ?? "",
      unit: item.unit || "kg",
      purchaseDate: item.purchaseDate || "",
      expiryDate: item.expiryDate || "",
      opened: item.opened || false
    });

    setShowForm(true);
  };

  // Save pantry item
  const saveItem = async (e) => {
    e.preventDefault();

    const payload = {
      ...form,
      quantity: Number(form.quantity)
    };

    try {
      if (editingItem) {
        await axios.put(`${API}/${editingItem.id}`, payload);
      } else {
        await axios.post(API, payload);
      }

      setShowForm(false);
      setEditingItem(null);
      setForm({ ...initialPantryForm });

      await loadItems();
    } catch {
      setError("Could not save pantry item.");
    }
  };

  const closeForm = () => {
    setShowForm(false);
    setEditingItem(null);
    setForm({ ...initialPantryForm });
  };

  // Record food waste and remove the item from active pantry
  const markAsWasted = async (item) => {
    const confirmed = window.confirm(
      `Record ${item.itemName} as wasted? This will remove it from your active pantry and save it in waste history.`
    );
    if (!confirmed) return;

    try {
      await axios.post(`${WASTE_API}/${item.id}`);
      await Promise.all([loadItems(), loadWasteRecords()]);
      setError("");
    } catch {
      setError("Could not record this item as wasted.");
    }
  };

  // Delete pantry item
  const deleteItem = async (id) => {
    if (!window.confirm("Delete this pantry item?")) return;

    try {
      await axios.delete(`${API}/${id}`);
      await loadItems();
    } catch {
      setError("Could not delete pantry item.");
    }
  };

  // Expiry status and in-app notification rules
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const getDaysUntilExpiry = (expiryDate) => {
    if (!expiryDate) return null;

    const expiry = new Date(`${expiryDate}T00:00:00`);
    if (Number.isNaN(expiry.getTime())) return null;

    return Math.round(
      (expiry.getTime() - today.getTime()) / 86400000
    );
  };

  const getStatus = (expiryDate) => {
    if (!expiryDate) return "No expiry date";

    const days = getDaysUntilExpiry(expiryDate);
    if (days === null) return "No expiry date";
    if (days < 0) return "Expired";
    if (days === 0) return "Expiring Today";
    if (days <= 7) return "Expiring Soon";

    return "Fresh";
  };

  // Dashboard statistics
  const expired = items.filter(
    (item) => getStatus(item.expiryDate) === "Expired"
  ).length;

  const expiring = items.filter((item) =>
    ["Expiring Today", "Expiring Soon"].includes(getStatus(item.expiryDate))
  ).length;

  const fresh = items.filter(
    (item) => getStatus(item.expiryDate) === "Fresh"
  ).length;

  // Items that need attention on the dashboard
  const expiryAlerts = items
    .filter((item) =>
      ["Expired", "Expiring Today", "Expiring Soon"].includes(
        getStatus(item.expiryDate)
      )
    )
    .sort((a, b) => {
      const aDays = getDaysUntilExpiry(a.expiryDate);
      const bDays = getDaysUntilExpiry(b.expiryDate);
      return (aDays ?? Number.MAX_SAFE_INTEGER) -
        (bDays ?? Number.MAX_SAFE_INTEGER);
    });

  // Search and category filter
  const filteredItems = items.filter((item) => {
    const matchesSearch = (item.itemName || "")
      .toLowerCase()
      .includes(searchTerm.trim().toLowerCase());

    const matchesCategory =
      categoryFilter === "All" || item.category === categoryFilter;

    return matchesSearch && matchesCategory;
  });

  // Consume First
  const consumeFirstItems = items
    .filter(
      (item) =>
        item.expiryDate &&
        getStatus(item.expiryDate) !== "Expired"
    )
    .sort(
      (a, b) =>
        new Date(a.expiryDate) - new Date(b.expiryDate)
    )
    .slice(0, 3);

  // Add shopping item
  const addShoppingItem = async (e) => {
    e.preventDefault();

    try {
      await axios.post(SHOP_API, {
        ...shoppingForm,
        quantity: Number(shoppingForm.quantity)
      });

      setShoppingForm({ ...initialShoppingForm });
      setError("");
      await loadShoppingItems();
    } catch {
      setError("Could not add shopping item.");
    }
  };

  // Toggle purchased status
  const togglePurchased = async (id) => {
    try {
      await axios.patch(`${SHOP_API}/${id}/toggle`);
      await loadShoppingItems();
    } catch {
      setError("Could not update purchase status.");
    }
  };

  // Delete shopping item
  const deleteShoppingItem = async (id) => {
    if (!window.confirm("Delete this shopping item?")) return;

    try {
      await axios.delete(`${SHOP_API}/${id}`);
      await loadShoppingItems();
    } catch {
      setError("Could not delete shopping item.");
    }
  };
  // Transfer purchased item into pantry
  const transferToPantry = async (e) => {
    e.preventDefault();

    if (!transferItem) return;

    try {
      // First save the item in pantry
      await axios.post(API, {
        itemName: transferItem.itemName,
        category: transferForm.category,
        quantity: Number(transferItem.quantity),
        unit: transferItem.unit,
        purchaseDate: transferForm.purchaseDate || null,
        expiryDate: transferForm.expiryDate || null,
        opened: false
      });

      // Delete from shopping list only after pantry save succeeds
      await axios.delete(`${SHOP_API}/${transferItem.id}`);

      setTransferItem(null);

      setTransferForm({
        category: "Other",
        purchaseDate: new Date().toLocaleDateString("en-CA"),
        expiryDate: ""
      });

      await loadItems();
      await loadShoppingItems();

      setError("");
    } catch {
      setError(
        "Transfer could not be completed. Please check the pantry and shopping list."
      );
    }
  };

  const pendingCount = shoppingItems.filter(
    (item) => !item.purchased
  ).length;

  const purchasedCount = shoppingItems.filter(
    (item) => item.purchased
  ).length;

  const totalWastedQuantity = wasteRecords.reduce(
    (total, record) => total + (Number(record.quantity) || 0),
    0
  );

  const wasteByCategory = wasteRecords.reduce((groups, record) => {
    const category = record.category || "Other";
    groups[category] = (groups[category] || 0) + (Number(record.quantity) || 0);
    return groups;
  }, {});

  const maxCategoryWaste = Math.max(1, ...Object.values(wasteByCategory));

  return (
    <div className="app">
      {/* Sidebar */}
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-icon">🥬</span>
          <span>PantryPal</span>
        </div>

        <p className="menu-label">MENU</p>

        {["Dashboard", "My Pantry", "Expiry Tracking", "Shopping List", "Food Waste Analytics"].map(
          (name) => (
            <button
              key={name}
              className={`nav-item ${page === name ? "active" : ""}`}
              onClick={() => {
                setPage(name);
                setError("");
              }}
            >
              {name === "Dashboard" && "▦"}
              {name === "My Pantry" && "▤"}
              {name === "Expiry Tracking" && "◷"}
              {name === "Shopping List" && "🛒"}
              {name === "Food Waste Analytics" && "📊"}
              &nbsp; {name}
            </button>
          )
        )}

        <div className="sidebar-bottom">
          <div className="tip-card">
            <span>🌱</span>
            <h3>Reduce food waste</h3>
            <p>Small steps make a big difference.</p>
          </div>
          <p className="version">PantryPal · 1.0</p>
        </div>
      </aside>

      {/* Main content */}
      <main className="main">
        <header className="topbar">
          <div>
            <p className="breadcrumb">Workspace / {page}</p>
            <h2>{page}</h2>
          </div>

          <div className="account-actions">
            <span>Hi, {userName}</span>
            <button onClick={onLogout}>Logout</button>
          </div>
          {page !== "Shopping List" && page !== "Food Waste Analytics" && (
            <button className="add-button" onClick={openAddForm}>
              + Add New Item
            </button>
          )}
        </header>

        {error && <p className="error-message">{error}</p>}

        {/* DASHBOARD */}
        {page === "Dashboard" && (
          <>
            <section className="welcome">
              <div>
                <p className="welcome-small">YOUR SMART PANTRY</p>
                <h1>Good food. Less waste. 🌿</h1>
                <p>
                  Keep track of your groceries and never miss an expiry date.
                </p>
              </div>
              <div className="welcome-emoji">🥑</div>
            </section>

            <section className="stats">
              <div className="stat-card">
                <div className="stat-icon green">▤</div>
                <p>Total Items</p>
                <h2>{items.length}</h2>
                <span>Items in your pantry</span>
              </div>

              <div className="stat-card">
                <div className="stat-icon orange">◷</div>
                <p>Expiring Soon</p>
                <h2>{expiring}</h2>
                <span>Today and within the next 7 days</span>
              </div>

              <div className="stat-card">
                <div className="stat-icon red">!</div>
                <p>Expired Items</p>
                <h2>{expired}</h2>
                <span>Past their expiry date</span>
              </div>

              <div className="stat-card">
                <div className="stat-icon blue">✓</div>
                <p>Fresh Items</p>
                <h2>{fresh}</h2>
                <span>Not expiring soon</span>
              </div>
            </section>

            <section className="expiry-alerts">
              <div className="section-heading">
                <div>
                  <h2>🔔 Expiry Notifications</h2>
                  <p>Items that need your attention today or within the next 7 days.</p>
                </div>
                <button
                  className="text-button"
                  onClick={() => setPage("Expiry Tracking")}
                >
                  View all
                </button>
              </div>

              {expiryAlerts.length === 0 ? (
                <div className="expiry-alert-empty">
                  <span>✅</span>
                  <p>You're all caught up! No expired or soon-to-expire items.</p>
                </div>
              ) : (
                <div className="expiry-alert-list">
                  {expiryAlerts.slice(0, 5).map((item) => {
                    const status = getStatus(item.expiryDate);
                    const days = getDaysUntilExpiry(item.expiryDate);
                    const timing =
                      status === "Expired"
                        ? `${Math.abs(days)} day${Math.abs(days) === 1 ? "" : "s"} overdue`
                        : status === "Expiring Today"
                          ? "Expires today"
                          : `Expires in ${days} day${days === 1 ? "" : "s"}`;

                    return (
                      <div className="expiry-alert-item" key={item.id}>
                        <div className="expiry-alert-info">
                          <strong>{item.itemName}</strong>
                          <span>{item.quantity} {item.unit} · {item.category}</span>
                        </div>
                        <div className="expiry-alert-meta">
                          <span className={`expiry-alert-status ${status.toLowerCase().replaceAll(" ", "-")}`}>
                            {status}
                          </span>
                          <small>{timing}</small>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            <section className="consume-section">
              <div className="section-heading">
                <div>
                  <h2>🥗 Consume First</h2>
                  <p>Prioritize groceries with the nearest expiry dates.</p>
                </div>
                <span className="priority-label">Smart Priority</span>
              </div>

              {consumeFirstItems.length === 0 ? (
                <div className="consume-empty">
                  <span>🌱</span>
                  <p>No upcoming expiry items.</p>
                </div>
              ) : (
                <div className="consume-list">
                  {consumeFirstItems.map((item, index) => (
                    <div className="consume-item" key={item.id}>
                      <div className="consume-number">{index + 1}</div>

                      <div className="consume-details">
                        <h3>{item.itemName}</h3>
                        <p>
                          {item.quantity} {item.unit} · {item.category}
                        </p>
                      </div>

                      <div className="consume-expiry">
                        <span
                          className={
                            getStatus(item.expiryDate) === "Expiring Soon"
                              ? "priority-urgent"
                              : "priority-normal"
                          }
                        >
                          {getStatus(item.expiryDate)}
                        </span>
                        <small>{item.expiryDate}</small>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="inventory">
              <div className="section-heading">
                <div>
                  <h2>Pantry Inventory</h2>
                  <p>Your recently stored groceries.</p>
                </div>
                <button
                  className="text-button"
                  onClick={loadItems}
                >
                  ↻ Refresh
                </button>
              </div>

              {pantryLoading ? (
                <p className="empty">Loading pantry items...</p>
              ) : items.length === 0 ? (
                <div className="empty">
                  <span>🧺</span>
                  <h3>Your pantry is empty</h3>
                  <p>Add your first grocery item to get started.</p>
                </div>
              ) : (
                <div className="table-wrapper">
                  <table>
                    <thead>
                      <tr>
                        <th>ITEM NAME</th>
                        <th>CATEGORY</th>
                        <th>QUANTITY</th>
                        <th>EXPIRY DATE</th>
                        <th>STATUS</th>
                      </tr>
                    </thead>
                    <tbody>
                      {items.slice(0, 5).map((item) => (
                        <tr key={item.id}>
                          <td className="item-name">{item.itemName}</td>
                          <td>{item.category}</td>
                          <td>{item.quantity} {item.unit}</td>
                          <td>{item.expiryDate || "—"}</td>
                          <td>
                            <span className={`status ${getStatus(item.expiryDate).toLowerCase().replace(" ", "-")}`}>
                              {getStatus(item.expiryDate)}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </>
        )}

        {/* MY PANTRY */}
        {page === "My Pantry" && (
          <section className="inventory">
            <div className="section-heading">
              <div>
                <h2>My Pantry</h2>
                <p>Search, filter, edit and manage your groceries.</p>
              </div>
              <button className="text-button" onClick={loadItems}>
                ↻ Refresh
              </button>
            </div>

            <div className="inventory-controls">
              <input
                placeholder="Search pantry items..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />

              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
              >
                <option value="All">All Categories</option>
                <option value="Vegetables">Vegetables</option>
                <option value="Fruits">Fruits</option>
                <option value="Dairy">Dairy</option>
                <option value="Grains">Grains</option>
                <option value="Snacks">Snacks</option>
                <option value="Beverages">Beverages</option>
                <option value="Other">Other</option>
              </select>
            </div>

            {pantryLoading ? (
              <p className="empty">Loading pantry items...</p>
            ) : filteredItems.length === 0 ? (
              <div className="empty">
                <span>🔍</span>
                <h3>No matching items</h3>
                <p>Try another search or add a grocery.</p>
              </div>
            ) : (
              <div className="table-wrapper">
                <table>
                  <thead>
                    <tr>
                      <th>ITEM NAME</th>
                      <th>CATEGORY</th>
                      <th>QUANTITY</th>
                      <th>EXPIRY DATE</th>
                      <th>STATUS</th>
                      <th>ACTION</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredItems.map((item) => (
                      <tr key={item.id}>
                        <td className="item-name">{item.itemName}</td>
                        <td>{item.category}</td>
                        <td>{item.quantity} {item.unit}</td>
                        <td>{item.expiryDate || "—"}</td>
                        <td>
                          <span className={`status ${getStatus(item.expiryDate).toLowerCase().replace(" ", "-")}`}>
                            {getStatus(item.expiryDate)}
                          </span>
                        </td>
                        <td>
                          <button className="edit-button" onClick={() => startEdit(item)}>
                            Edit
                          </button>
                          <button
                            className="waste-button"
                            onClick={() => markAsWasted(item)}
                          >
                            Mark as Wasted
                          </button>
                          <button className="delete-button" onClick={() => deleteItem(item.id)}>
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

        {/* EXPIRY TRACKING */}
        {page === "Expiry Tracking" && (
          <section className="inventory">
            <div className="section-heading">
              <div>
                <h2>Expiry Tracking</h2>
                <p>Monitor grocery expiry dates.</p>
              </div>
              <button className="text-button" onClick={loadItems}>↻ Refresh</button>
            </div>

            <div className="expiry-groups">
              {["Expired", "Expiring Today", "Expiring Soon", "Fresh", "No expiry date"].map((status) => {
                const groupItems = items.filter(
                  (item) => getStatus(item.expiryDate) === status
                );

                return (
                  <div className="expiry-group" key={status}>
                    <h3>{status} ({groupItems.length})</h3>
                    {groupItems.length === 0 ? (
                      <p className="expiry-none">No items in this category.</p>
                    ) : (
                      groupItems.map((item) => (
                        <div className="expiry-row" key={item.id}>
                          <span>{item.itemName}</span>
                          <span>{item.expiryDate || "No date"}</span>
                        </div>
                      ))
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* FOOD WASTE ANALYTICS */}
        {page === "Food Waste Analytics" && (
          <>
            <section className="welcome waste-welcome">
              <div>
                <p className="welcome-small">WASTE MONITORING</p>
                <h1>Understand your food waste. 📊</h1>
                <p>Track recorded waste and identify categories that need attention.</p>
              </div>
              <div className="welcome-emoji">♻️</div>
            </section>

            <section className="stats">
              <div className="stat-card">
                <div className="stat-icon red">!</div>
                <p>Waste Records</p>
                <h2>{wasteRecords.length}</h2>
                <span>Items recorded as wasted</span>
              </div>
              <div className="stat-card">
                <div className="stat-icon orange">⚖</div>
                <p>Total Quantity Wasted</p>
                <h2>{totalWastedQuantity.toFixed(2)}</h2>
                <span>Sum of recorded quantities; units may differ</span>
              </div>
              <div className="stat-card">
                <div className="stat-icon blue">▤</div>
                <p>Categories Affected</p>
                <h2>{Object.keys(wasteByCategory).length}</h2>
                <span>Categories with waste records</span>
              </div>
            </section>

            <section className="inventory waste-analytics">
              <div className="section-heading">
                <div>
                  <h2>Waste by Category</h2>
                  <p>Recorded quantity grouped by grocery category.</p>
                </div>
                <button className="text-button" onClick={loadWasteRecords}>
                  ↻ Refresh
                </button>
              </div>

              {wasteLoading ? (
                <p className="empty">Loading waste analytics...</p>
              ) : Object.keys(wasteByCategory).length === 0 ? (
                <div className="empty">
                  <span>🌱</span>
                  <h3>No waste records yet</h3>
                  <p>Use “Mark as Wasted” in My Pantry to start tracking food waste.</p>
                </div>
              ) : (
                <div className="waste-category-list">
                  {Object.entries(wasteByCategory).map(([category, quantity]) => (
                    <div className="waste-category-row" key={category}>
                      <div className="waste-category-label">
                        <strong>{category}</strong>
                        <span>{quantity.toFixed(2)}</span>
                      </div>
                      <div className="waste-bar-track">
                        <div
                          className="waste-bar-fill"
                          style={{ width: `${(quantity / maxCategoryWaste) * 100}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="inventory">
              <div className="section-heading">
                <div>
                  <h2>Waste History</h2>
                  <p>Items explicitly recorded as wasted.</p>
                </div>
              </div>

              {wasteLoading ? (
                <p className="empty">Loading waste history...</p>
              ) : wasteRecords.length === 0 ? (
                <div className="empty">
                  <p>No waste history available.</p>
                </div>
              ) : (
                <div className="table-wrapper">
                  <table>
                    <thead>
                      <tr>
                        <th>ITEM NAME</th>
                        <th>CATEGORY</th>
                        <th>QUANTITY</th>
                        <th>EXPIRY DATE</th>
                        <th>WASTED DATE</th>
                      </tr>
                    </thead>
                    <tbody>
                      {wasteRecords.map((record) => (
                        <tr key={record.id}>
                          <td className="item-name">{record.itemName}</td>
                          <td>{record.category || "Other"}</td>
                          <td>{record.quantity} {record.unit}</td>
                          <td>{record.expiryDate || "—"}</td>
                          <td>{record.wastedDate || "—"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </>
        )}

        {/* SHOPPING LIST */}
        {page === "Shopping List" && (
          <>
            <section className="welcome shopping-welcome">
              <div>
                <p className="welcome-small">YOUR SHOPPING PLANNER</p>
                <h1>Plan your next grocery run. 🛒</h1>
                <p>Keep track of what you need to buy.</p>
              </div>
              <div className="welcome-emoji">🛍️</div>
            </section>

            <section className="stats">
              <div className="stat-card">
                <div className="stat-icon orange">◷</div>
                <p>Pending Items</p>
                <h2>{pendingCount}</h2>
                <span>Still to purchase</span>
              </div>

              <div className="stat-card">
                <div className="stat-icon green">✓</div>
                <p>Purchased</p>
                <h2>{purchasedCount}</h2>
                <span>Already purchased</span>
              </div>

              <div className="stat-card">
                <div className="stat-icon blue">▤</div>
                <p>Total Items</p>
                <h2>{shoppingItems.length}</h2>
                <span>On your shopping list</span>
              </div>
            </section>

            <section className="inventory shopping-inventory">
              <div className="section-heading">
                <div>
                  <h2>My Shopping List</h2>
                  <p>Add groceries and mark them as purchased.</p>
                </div>
                <button className="text-button" onClick={loadShoppingItems}>
                  ↻ Refresh
                </button>
              </div>

              <form className="shopping-form" onSubmit={addShoppingItem}>
                <input
                  name="itemName"
                  placeholder="Enter grocery name"
                  value={shoppingForm.itemName}
                  onChange={handleShoppingChange}
                  required
                />

                <input
                  name="quantity"
                  type="number"
                  min="0.01"
                  step="any"
                  placeholder="Quantity"
                  value={shoppingForm.quantity}
                  onChange={handleShoppingChange}
                  required
                />

                <select
                  name="unit"
                  value={shoppingForm.unit}
                  onChange={handleShoppingChange}
                >
                  <option>pieces</option>
                  <option>kg</option>
                  <option>g</option>
                  <option>litre</option>
                  <option>ml</option>
                  <option>pack</option>
                </select>

                <button type="submit" className="add-button">
                  + Add
                </button>
              </form>

              {shoppingLoading ? (
                <p className="empty">Loading shopping list...</p>
              ) : shoppingItems.length === 0 ? (
                <div className="empty">
                  <span>🛒</span>
                  <h3>Your shopping list is empty</h3>
                  <p>Add the groceries you need to purchase.</p>
                </div>
              ) : (
                <div className="shopping-list">
                  {shoppingItems.map((item) => (
                    <div
                      className={`shopping-row ${item.purchased ? "purchased" : ""}`}
                      key={item.id}
                    >
                      <label className="shopping-check">
                        <input
                          type="checkbox"
                          checked={item.purchased}
                          onChange={() => togglePurchased(item.id)}
                        />

                        <span className="shopping-name">
                          {item.itemName}
                        </span>
                      </label>

                      <span className="shopping-quantity">
                        {item.quantity} {item.unit}
                      </span>

                      <span className={`purchase-status ${item.purchased ? "done" : "pending"}`}>
                        {item.purchased ? "Purchased" : "Pending"}
                      </span>

                      <div className="shopping-actions">
                        {item.purchased && (
                          <button
                            className="transfer-button"
                            onClick={() => {
                              setTransferItem(item);
                              setTransferForm({
                                category: "Other",
                                purchaseDate: new Date().toLocaleDateString("en-CA"),
                                expiryDate: ""
                              });
                            }}
                          >
                            + Add to Pantry
                          </button>
                        )}

                        <button
                          className="delete-button"
                          onClick={() => deleteShoppingItem(item.id)}
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </>
        )}

        {/* TRANSFER SHOPPING ITEM TO PANTRY */}
        {transferItem && (
          <div className="modal-overlay">
            <form className="modal" onSubmit={transferToPantry}>
              <div className="modal-heading">
                <div>
                  <h2>Add to Pantry</h2>
                  <p>Complete the details for your purchased grocery.</p>
                </div>

                <button
                  type="button"
                  className="close-button"
                  onClick={() => setTransferItem(null)}
                >
                  ×
                </button>
              </div>

              <div className="transfer-summary">
                <h3>{transferItem.itemName}</h3>
                <p>
                  Quantity: {transferItem.quantity} {transferItem.unit}
                </p>
              </div>

              <label>Category</label>
              <select
                value={transferForm.category}
                onChange={(e) =>
                  setTransferForm({
                    ...transferForm,
                    category: e.target.value
                  })
                }
              >
                <option>Vegetables</option>
                <option>Fruits</option>
                <option>Dairy</option>
                <option>Grains</option>
                <option>Snacks</option>
                <option>Beverages</option>
                <option>Other</option>
              </select>

              <label>Purchase Date</label>
              <input
                type="date"
                value={transferForm.purchaseDate}
                onChange={(e) =>
                  setTransferForm({
                    ...transferForm,
                    purchaseDate: e.target.value
                  })
                }
              />

              <label>Expiry Date</label>
              <input
                type="date"
                min={transferForm.purchaseDate || undefined}
                value={transferForm.expiryDate}
                onChange={(e) =>
                  setTransferForm({
                    ...transferForm,
                    expiryDate: e.target.value
                  })
                }
              />

              <button type="submit" className="submit-button">
                Save to Pantry
              </button>
            </form>
          </div>
        )}


        {/* PANTRY ADD/EDIT MODAL */}
        {showForm && (
          <div className="modal-overlay">
            <form className="modal" onSubmit={saveItem}>
              <div className="modal-heading">
                <div>
                  <h2>
                    {editingItem ? "Edit Pantry Item" : "Add Pantry Item"}
                  </h2>
                  <p>Enter your grocery details below.</p>
                </div>

                <button type="button" className="close-button" onClick={closeForm}>
                  ×
                </button>
              </div>

              <label>Item Name</label>
              <input
                name="itemName"
                value={form.itemName}
                onChange={handleChange}
                placeholder="e.g. Milk"
                required
              />

              <div className="form-row">
                <div>
                  <label>Category</label>
                  <select name="category" value={form.category} onChange={handleChange}>
                    <option>Vegetables</option>
                    <option>Fruits</option>
                    <option>Dairy</option>
                    <option>Grains</option>
                    <option>Snacks</option>
                    <option>Beverages</option>
                    <option>Other</option>
                  </select>
                </div>

                <div>
                  <label>Quantity</label>
                  <input
                    name="quantity"
                    type="number"
                    min="0.01"
                    step="any"
                    value={form.quantity}
                    onChange={handleChange}
                    required
                  />
                </div>
              </div>

              <label>Unit</label>
              <select name="unit" value={form.unit} onChange={handleChange}>
                <option>kg</option>
                <option>g</option>
                <option>litre</option>
                <option>ml</option>
                <option>pack</option>
                <option>pieces</option>
              </select>

              <div className="form-row">
                <div>
                  <label>Purchase Date</label>
                  <input
                    type="date"
                    name="purchaseDate"
                    value={form.purchaseDate}
                    onChange={handleChange}
                  />
                </div>

                <div>
                  <label>Expiry Date</label>
                  <input
                    type="date"
                    name="expiryDate"
                    value={form.expiryDate}
                    onChange={handleChange}
                  />
                </div>
              </div>

              <label className="checkbox-label">
                <input
                  type="checkbox"
                  name="opened"
                  checked={form.opened}
                  onChange={handleChange}
                />
                Item has been opened
              </label>

              <button type="submit" className="submit-button">
                {editingItem ? "Update Item" : "Save Item"}
              </button>
            </form>
          </div>
        )}
      </main>
    </div>
  );
}

function App() {
  const [session, setSession] = useState(() => {
    const token = localStorage.getItem("pantrypal_token");
    const fullName = localStorage.getItem("pantrypal_name");
    const email = localStorage.getItem("pantrypal_email");
    if (token) axios.defaults.headers.common.Authorization = `Bearer ${token}`;
    return token ? { token, fullName: fullName || "", email: email || "" } : null;
  });
  const [authMode, setAuthMode] = useState("login");
  const [authForm, setAuthForm] = useState({ fullName: "", email: "", password: "" });
  const [authError, setAuthError] = useState("");
  const [authBusy, setAuthBusy] = useState(false);

  const submitAuth = async (event) => {
    event.preventDefault(); setAuthError(""); setAuthBusy(true);
    try {
      const endpoint = authMode === "register" ? "register" : "login";
      const payload = authMode === "register" ? authForm : { email: authForm.email, password: authForm.password };
      const response = await axios.post(`http://localhost:8080/api/auth/${endpoint}`, payload);
      const data = response.data;
      localStorage.setItem("pantrypal_token", data.token);
      localStorage.setItem("pantrypal_name", data.fullName);
      localStorage.setItem("pantrypal_email", data.email);
      axios.defaults.headers.common.Authorization = `Bearer ${data.token}`;
      setSession(data);
    } catch (error) {
      setAuthError(error.response?.data?.message || "Could not connect to PantryPal. Check that the backend is running.");
    } finally { setAuthBusy(false); }
  };

  const logout = () => {
    localStorage.removeItem("pantrypal_token"); localStorage.removeItem("pantrypal_name"); localStorage.removeItem("pantrypal_email");
    delete axios.defaults.headers.common.Authorization; setSession(null); setAuthForm({ fullName: "", email: "", password: "" });
  };

  if (session) return <PantryDashboard onLogout={logout} userName={session.fullName} />;

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-brand">🥬 <span>PantryPal</span></div>
        <h1>{authMode === "register" ? "Create your account" : "Welcome back"}</h1>
        <p className="auth-subtitle">{authMode === "register" ? "Start managing your pantry smarter." : "Sign in to manage your pantry."}</p>
        <form onSubmit={submitAuth} className="auth-form">
          {authMode === "register" && <label>Full name<input required value={authForm.fullName} onChange={e=>setAuthForm({...authForm,fullName:e.target.value})} placeholder="Your name" /></label>}
          <label>Email address<input required type="email" value={authForm.email} onChange={e=>setAuthForm({...authForm,email:e.target.value})} placeholder="you@example.com" /></label>
          <label>Password<input required minLength={8} type="password" value={authForm.password} onChange={e=>setAuthForm({...authForm,password:e.target.value})} placeholder="At least 8 characters" /></label>
          {authError && <p className="auth-error">{authError}</p>}
          <button type="submit" disabled={authBusy}>{authBusy ? "Please wait..." : authMode === "register" ? "Create account" : "Login"}</button>
        </form>
        <p className="auth-switch">{authMode === "register" ? "Already have an account?" : "New to PantryPal?"} <button type="button" onClick={()=>{setAuthMode(authMode === "register" ? "login" : "register");setAuthError("");}}> {authMode === "register" ? "Login" : "Create an account"}</button></p>
        {authMode === "register" && <small className="auth-note">Your existing PantryPal records will be linked to the first account you create.</small>}
      </div>
    </div>
  );
}

export default App;
