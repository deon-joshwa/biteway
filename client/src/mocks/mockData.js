// Mock catalogue built from docs/api.md shapes (5 restaurants, 40 foods).
// FRONTEND never seeds the shared database; this data lives only in the client
// until the BACKEND PR is on main (AGENTS.md section 16). Removed in F09 switch-over.
const img = (id) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=900&q=70`;

export const RESTAURANTS = [
  {
    id: '665f1a2b3c4d5e6f7a8b9c01',
    name: 'Coastal Spice Kitchen',
    description: 'Coastal Karnataka home cooking, coconut and byadgi chilli',
    cuisine: ['South Indian', 'Seafood'],
    address: 'Hampankatta, Mangaluru',
    image: img('photo-1585937421612-70a008356fbe'),
    rating: 4.4,
    reviewCount: 128,
    isOpen: true,
    minOrder: 9900,
  },
  {
    id: '665f1a2b3c4d5e6f7a8b9d02',
    name: 'Malabar Biryani House',
    description: 'Dum biryanis and Malabar parottas, Friday specials',
    cuisine: ['Biryani', 'Mughlai'],
    address: 'Bejai, Mangaluru',
    image: img('photo-1589302168068-964664d93dc0'),
    rating: 4.6,
    reviewCount: 342,
    isOpen: true,
    minOrder: 14900,
  },
  {
    id: '665f1a2b3c4d5e6f7a8b9d03',
    name: 'Napoli Slice',
    description: 'Wood-fired pizzas and garlic breadsticks',
    cuisine: ['Italian', 'Pizza'],
    address: 'Kadri Road, Mangaluru',
    image: img('photo-1513104890138-7c749659a591'),
    rating: 4.2,
    reviewCount: 98,
    isOpen: false,
    minOrder: 19900,
  },
  {
    id: '665f1a2b3c4d5e6f7a8b9e04',
    name: 'Green Bowl',
    description: 'Salads, grain bowls and cold-pressed juices',
    cuisine: ['Healthy', 'Salads'],
    address: 'Milagres, Mangaluru',
    image: img('photo-1512621776951-a57141f2eefd'),
    rating: 4.3,
    reviewCount: 76,
    isOpen: true,
    minOrder: 9900,
  },
  {
    id: '665f1a2b3c4d5e6f7a8b9e05',
    name: 'Udupi Sattvic',
    description: 'No onion, no garlic sattvic thalis and dosas',
    cuisine: ['South Indian', 'Vegetarian'],
    address: 'Car Street, Udupi',
    image: img('photo-1630383249896-424e482df921'),
    rating: 4.5,
    reviewCount: 210,
    isOpen: true,
    minOrder: 9900,
  },
];

const R = {
  coastal: RESTAURANTS[0].id,
  malabar: RESTAURANTS[1].id,
  napoli: RESTAURANTS[2].id,
  green: RESTAURANTS[3].id,
  udupi: RESTAURANTS[4].id,
};

let seq = 0;
const food = (restaurantId, name, category, price, isVeg, image, extra = {}) => ({
  id: `665f1a2b3c4d5e6f7a8c${String(++seq).padStart(2, '0')}`,
  restaurantId,
  name,
  description: extra.description || `${name} from ${RESTAURANTS.find((r) => r.id === restaurantId).name}`,
  category,
  price,
  image,
  isVeg,
  isAvailable: extra.isAvailable !== false,
});

export const FOODS = [
  // Coastal Spice Kitchen (8)
  food(R.coastal, 'Neer Dosa', 'Breakfast', 6000, true, img('photo-1630383249896-424e482df921')),
  food(R.coastal, 'Chicken Curry by the Lake', 'Curry', 18900, false, img('photo-1585937421612-70a008356fbe')),
  food(R.coastal, 'Prawn Ghee Roast', 'Seafood', 24900, false, img('photo-1625944230945-1b7dd3b949ab')),
  food(R.coastal, 'Bangude Pulimunchi', 'Seafood', 19900, false, img('photo-1611599537845-1c7aca0091c0')),
  food(R.coastal, 'Kori Rotti', 'Curry', 22900, false, img('photo-1565557623262-b51c2513a641')),
  food(R.coastal, 'Coconut Rice', 'Rice', 9000, true, img('photo-1512058564366-18510be2db19')),
  food(R.coastal, 'Crab Masala', 'Seafood', 29900, false, img('photo-1559742811-822873691df8')),
  food(R.coastal, 'Solkadhi', 'Beverages', 5000, true, img('photo-1610970881699-44a5587cabec'), { isAvailable: false }),
  // Malabar Biryani House (8)
  food(R.malabar, 'Chicken Dum Biryani', 'Biryani', 17900, false, img('photo-1589302168068-964664d93dc0')),
  food(R.malabar, 'Mutton Dum Biryani', 'Biryani', 24900, false, img('photo-1589302168068-964664d93dc0')),
  food(R.malabar, 'Subz Veg Biryani', 'Biryani', 12900, true, img('photo-1596797038530-2c107229654b')),
  food(R.malabar, 'Malabar Parotta (2 pc)', 'Breads', 4000, true, img('photo-1565557623262-b51c2513a641')),
  food(R.malabar, 'Beef Ularthiyathu', 'Curry', 21900, false, img('photo-1603360946369-dc9bb6258143')),
  food(R.malabar, 'Egg Appam', 'Breakfast', 7000, true, img('photo-1589301760014-d929f3979dbc')),
  food(R.malabar, 'Anjal Fish Fry', 'Seafood', 16900, false, img('photo-1580476262798-bddd9f4b7369')),
  food(R.malabar, 'Gulab Jamun (4 pc)', 'Dessert', 6000, true, img('photo-1488477181946-6428a0291777')),
  // Napoli Slice (8)
  food(R.napoli, 'Margherita Classica', 'Pizza', 19900, true, img('photo-1574071318508-1cdbab80d002')),
  food(R.napoli, 'Peppy Paneer Pizza', 'Pizza', 24900, true, img('photo-1513104890138-7c749659a591')),
  food(R.napoli, 'Farmhouse Veggie Pizza', 'Pizza', 27900, true, img('photo-1565299624946-b28f40a0ae38')),
  food(R.napoli, 'Pepperoni Blast Pizza', 'Pizza', 32900, false, img('photo-1628840042765-356cda07504e')),
  food(R.napoli, 'Garlic Breadsticks', 'Sides', 12900, true, img('photo-1573140247632-f8fd74997d5c')),
  food(R.napoli, 'Tiramisu Cup', 'Dessert', 14900, true, img('photo-1571877227200-a0d98ea607e9')),
  food(R.napoli, 'Cold Coffee Frappe', 'Beverages', 9900, true, img('photo-1461023058943-07fcbe16d735')),
  food(R.napoli, 'Choco Lava Cake', 'Dessert', 10900, true, img('photo-1578985545062-69928b1d9587')),
  // Green Bowl (8)
  food(R.green, 'Quinoa Buddha Bowl', 'Salad', 16900, true, img('photo-1512621776951-a57141f2eefd')),
  food(R.green, 'Grilled Chicken Salad', 'Salad', 18900, false, img('photo-1546069901-ba9599a7e63c')),
  food(R.green, 'Sprouted Moong Salad', 'Salad', 11900, true, img('photo-1512621776951-a57141f2eefd')),
  food(R.green, 'Avocado Toast Plate', 'Breakfast', 14900, true, img('photo-1541519227354-08fa5d50c44d')),
  food(R.green, 'Green Detox Smoothie', 'Beverages', 9900, true, img('photo-1610970881699-44a5587cabec')),
  food(R.green, 'Protein Oats Bowl', 'Breakfast', 13900, true, img('photo-1517673132405-a56a62b18caf')),
  food(R.green, 'Tuna Crunch Salad', 'Salad', 19900, false, img('photo-1505253716362-afaea1d3d1af')),
  food(R.green, 'Berry Yogurt Parfait', 'Dessert', 10900, true, img('photo-1488477181946-6428a0291777')),
  // Udupi Sattvic (8)
  food(R.udupi, 'Masala Dosa', 'Breakfast', 8000, true, img('photo-1630383249896-424e482df921')),
  food(R.udupi, 'Idli Sambar (4 pc)', 'Breakfast', 6000, true, img('photo-1589301760014-d929f3979dbc')),
  food(R.udupi, 'Medu Vada (3 pc)', 'Breakfast', 7000, true, img('photo-1601050690597-df0568f70950')),
  food(R.udupi, 'Bisibele Bath', 'Rice', 9000, true, img('photo-1512058564366-18510be2db19')),
  food(R.udupi, 'Onion Uttapam', 'Breakfast', 9500, true, img('photo-1630383249896-424e482df921')),
  food(R.udupi, 'Filter Coffee', 'Beverages', 3000, true, img('photo-1509042239860-f550ce710b93')),
  food(R.udupi, 'Mangalore Bonda', 'Sides', 6500, true, img('photo-1601050690597-df0568f70950')),
  food(R.udupi, 'Holige Payasam', 'Dessert', 7000, true, img('photo-1488477181946-6428a0291777')),
];

// Demo accounts exist only in mock mode (shown on the login page). Never real credentials.
export const DEMO_USERS = [
  {
    id: '665f1a2b3c4d5e6f7a8b9e01',
    name: 'Asha Rao',
    email: 'customer@example.com',
    password: 'password123',
    phone: '9876543210',
    role: 'customer',
    restaurantId: null,
    addresses: [
      { id: '665f1a2b3c4d5e6f7aace01', label: 'Home', line: '12 Lalbagh Road', city: 'Mangaluru', pincode: '575003' },
    ],
  },
  {
    id: '665f1a2b3c4d5e6f7a8b9e02',
    name: 'Admin A',
    email: 'admin@example.com',
    password: 'password123',
    phone: '9876543211',
    role: 'admin',
    restaurantId: null,
    addresses: [],
  },
  {
    id: '665f1a2b3c4d5e6f7a8b9e03',
    name: 'Staff S',
    email: 'staff@example.com',
    password: 'password123',
    phone: '9876543212',
    role: 'restaurant_staff',
    restaurantId: RESTAURANTS[0].id,
    addresses: [],
  },
];

export const CUISINES = [...new Set(RESTAURANTS.flatMap((r) => r.cuisine))];
export const CATEGORIES = [...new Set(FOODS.map((f) => f.category))];
