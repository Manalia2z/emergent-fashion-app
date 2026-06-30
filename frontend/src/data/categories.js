// Fashion category tree per gender — used by CategoryPicker
// Keep this list curated; users can multi-select across groups.

export const CATEGORIES = {
  Men: [
    {
      group: "Topwear",
      items: ["T-Shirt", "Polo", "Casual Shirt", "Formal Shirt", "Henley", "Tank Top", "Sweatshirt", "Hoodie", "Sweater", "Cardigan"],
    },
    {
      group: "Bottomwear",
      items: ["Jeans", "Chinos", "Formal Trouser", "Cargo Pants", "Joggers", "Track Pants", "Shorts", "Pajama"],
    },
    {
      group: "Ethnic",
      items: ["Kurta", "Kurta Pajama Set", "Sherwani", "Nehru Jacket", "Pathani Suit", "Bandhgala", "Dhoti", "Lungi"],
    },
    {
      group: "Outerwear",
      items: ["Blazer", "Suit", "Bomber Jacket", "Denim Jacket", "Leather Jacket", "Overcoat", "Puffer Jacket", "Windcheater"],
    },
    {
      group: "Activewear",
      items: ["Sports T-Shirt", "Track Suit", "Gym Shorts", "Compression Wear", "Running Shorts"],
    },
    {
      group: "Footwear",
      items: ["Sneakers", "Loafers", "Formal Shoes", "Sandals", "Boots", "Ethnic Mojari"],
    },
    {
      group: "Accessories",
      items: ["Belt", "Watch", "Cap", "Sunglasses", "Tie", "Pocket Square", "Stole"],
    },
  ],

  Women: [
    {
      group: "Western Tops",
      items: ["T-Shirt", "Casual Top", "Crop Top", "Tank Top", "Tunic", "Shirt", "Bodysuit", "Blouse"],
    },
    {
      group: "Dresses",
      items: ["Maxi Dress", "Midi Dress", "Mini Dress", "Bodycon", "A-Line", "Wrap Dress", "Shirt Dress", "Party Dress", "Gown"],
    },
    {
      group: "Bottomwear",
      items: ["Skinny Jeans", "Straight Jeans", "Boyfriend Jeans", "Wide Leg", "Flared", "Palazzo", "Culottes", "Cigarette Pants", "Cargo", "Joggers", "Shorts", "Mini Skirt", "Midi Skirt", "Maxi Skirt", "Pencil Skirt", "Pleated Skirt"],
    },
    {
      group: "One Piece",
      items: ["Jumpsuit", "Dungaree", "Co-Ord Set", "Romper"],
    },
    {
      group: "Ethnic",
      items: ["Kurti", "Kurta Set", "Anarkali", "Saree (Cotton)", "Saree (Silk)", "Saree (Chiffon)", "Saree (Georgette)", "Saree (Banarasi)", "Salwar Suit", "Churidar", "Lehenga Choli", "Sharara", "Gharara", "Dupatta", "Ethnic Jacket"],
    },
    {
      group: "Outerwear",
      items: ["Blazer", "Trench Coat", "Leather Jacket", "Denim Jacket", "Cardigan", "Shrug", "Puffer Jacket"],
    },
    {
      group: "Activewear",
      items: ["Sports Tee", "Leggings", "Yoga Pants", "Sports Bra", "Tracksuit", "Gym Shorts", "Running Jacket"],
    },
    {
      group: "Loungewear",
      items: ["Night Dress", "Pajama Set", "Robe", "Kaftan", "Babydoll", "Camisole"],
    },
    {
      group: "Wedding / Occasion",
      items: ["Bridal Lehenga", "Reception Gown", "Cocktail Dress", "Designer Saree", "Party Wear Dress"],
    },
    {
      group: "Swimwear",
      items: ["Swimsuit", "Bikini", "Tankini", "Cover-Up"],
    },
    {
      group: "Footwear",
      items: ["Flats", "Heels", "Sandals", "Sneakers", "Wedges", "Boots", "Ethnic Juti"],
    },
    {
      group: "Accessories",
      items: ["Handbag", "Tote", "Clutch", "Sling Bag", "Earrings", "Necklace", "Bangles", "Scarf", "Belt", "Sunglasses"],
    },
  ],

  Kids: [
    {
      group: "Boys Wear",
      items: ["T-Shirt", "Shirt", "Shorts", "Jeans", "Joggers", "Kurta Pajama", "Sherwani", "Dungaree", "Hoodie", "Jacket"],
    },
    {
      group: "Girls Wear",
      items: ["Frock", "Top & Skirt", "Lehenga Choli", "Salwar Suit", "Jeans", "Leggings", "Party Dress", "Jumpsuit", "Hoodie"],
    },
    {
      group: "Infants",
      items: ["Romper", "Bodysuit", "Onesie", "Sleepsuit"],
    },
    {
      group: "Footwear",
      items: ["Sneakers", "Sandals", "School Shoes", "Booties"],
    },
    {
      group: "Accessories",
      items: ["Cap", "Backpack", "Hair Band", "Socks"],
    },
  ],
};

export const FILTERS = {
  Fabric: ["Cotton", "Silk", "Linen", "Wool", "Denim", "Chiffon", "Georgette", "Satin", "Velvet", "Organza", "Polyester", "Nylon", "Lycra", "Rayon", "Cashmere", "Leather", "Khadi", "Brocade", "Net"],
  Fit: ["Slim", "Regular", "Loose", "Tailored", "Oversized", "Bodycon"],
  Occasion: ["Casual", "Formal", "Office", "Party", "Wedding", "Festive", "Beach", "Athletic", "Date Night", "Loungewear"],
  Season: ["Summer", "Winter", "Monsoon", "All-Season"],
  Pattern: ["Solid", "Printed", "Striped", "Checked", "Floral", "Geometric", "Embroidered", "Sequinned", "Tie-Dye"],
  Color_Mood: ["Earthy", "Pastel", "Jewel-tone", "Monochrome", "Vibrant", "Neutral", "Metallic"],
  Length: ["Cropped", "Regular", "Long", "Ankle", "Floor-Length"],
};
