export interface Product {
  id: number;
  name: string;
  category: string;
  description: string;
  priceEth: string;   // price per unit in ETH (as string for ethers.js)
  priceUsd: number;   // approx USD for display
  stock: number;
  minOrder: number;
  maxOrder: number;
  image: string;      // emoji placeholder
  tags: string[];
  specs: Record<string, string>;
}

export const PRODUCTS: Product[] = [
  {
    id: 1,
    name: "Industrial Steel Bolts (M10)",
    category: "Fasteners",
    description: "High-tensile grade 8.8 steel bolts, zinc-plated for corrosion resistance. Suitable for heavy machinery and structural applications.",
    priceEth: "0.0001",
    priceUsd: 0.30,
    stock: 5000,
    minOrder: 100,
    maxOrder: 2000,
    image: "🔩",
    tags: ["steel", "fasteners", "industrial"],
    specs: { Material: "Grade 8.8 Steel", Coating: "Zinc-plated", Size: "M10 x 50mm", "Thread Pitch": "1.5mm" },
  },
  {
    id: 2,
    name: "Hydraulic Hose Assembly",
    category: "Hydraulics",
    description: "High-pressure hydraulic hose with crimped steel fittings. Rated for 300 bar working pressure. Used in construction and mining equipment.",
    priceEth: "0.002",
    priceUsd: 6.00,
    stock: 800,
    minOrder: 10,
    maxOrder: 500,
    image: "🔧",
    tags: ["hydraulics", "hose", "heavy-duty"],
    specs: { "Working Pressure": "300 bar", "Burst Pressure": "1200 bar", "Inner Diameter": "12mm", Length: "1 meter" },
  },
  {
    id: 3,
    name: "Industrial LED Panel Light",
    category: "Electrical",
    description: "IP65-rated LED panel for warehouses and factories. 150lm/W efficiency, 50,000h lifespan, instant-on with no flicker.",
    priceEth: "0.005",
    priceUsd: 15.00,
    stock: 1200,
    minOrder: 5,
    maxOrder: 200,
    image: "💡",
    tags: ["electrical", "lighting", "LED"],
    specs: { Power: "40W", Lumens: "6000lm", "IP Rating": "IP65", Lifespan: "50,000h", Voltage: "100-277V" },
  },
  {
    id: 4,
    name: "Pneumatic Control Valve",
    category: "Pneumatics",
    description: "5/2-way solenoid valve for automated pneumatic systems. Low power consumption, fast response, suitable for clean dry air.",
    priceEth: "0.008",
    priceUsd: 24.00,
    stock: 350,
    minOrder: 5,
    maxOrder: 100,
    image: "⚙️",
    tags: ["pneumatics", "valve", "automation"],
    specs: { Type: "5/2-way solenoid", "Port Size": "G1/4", Voltage: "24V DC", "Response Time": "15ms", Media: "Clean dry air" },
  },
  {
    id: 5,
    name: "Safety Gloves (Cut-Resistant)",
    category: "Safety",
    description: "Level E cut-resistant gloves with polyurethane palm coating. ANSI/ISEA 105 certified. Touchscreen compatible fingertips.",
    priceEth: "0.0003",
    priceUsd: 0.90,
    stock: 10000,
    minOrder: 50,
    maxOrder: 5000,
    image: "🧤",
    tags: ["safety", "PPE", "gloves"],
    specs: { "Cut Level": "ANSI A6 / Level E", Material: "HPPE + Fiberglass", Coating: "PU palm dip", Sizes: "S / M / L / XL" },
  },
  {
    id: 6,
    name: "Bearing Unit UCP205",
    category: "Bearings",
    description: "Pillow block bearing unit with cast iron housing. Pre-greased, self-aligning, suitable for shaft sizes 25mm. Common in conveyors and fans.",
    priceEth: "0.001",
    priceUsd: 3.00,
    stock: 2000,
    minOrder: 10,
    maxOrder: 1000,
    image: "🎯",
    tags: ["bearings", "mechanical", "conveyor"],
    specs: { "Shaft Diameter": "25mm", Housing: "Cast iron", Lubrication: "Pre-greased", "Max Speed": "6000 RPM", "Load Rating": "14kN" },
  },
];

export const CATEGORIES = ["All", ...Array.from(new Set(PRODUCTS.map(p => p.category)))];
