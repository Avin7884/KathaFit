export type Product = {
  id: string;
  name: string;
  category: string;
  price: number;
  colour: string;
  tone: string;
  vton: boolean;
  description: string;
};

export const products: Product[] = [
  { id: 'himalayan-tee', name: 'Himalayan Cotton Tee', category: 'T-Shirts', price: 1499, colour: 'Sage', tone: 'sage', vton: true, description: 'Heavyweight cotton with a relaxed everyday fit.' },
  { id: 'patan-shirt', name: 'Patan Linen Shirt', category: 'Casual Shirts', price: 3399, colour: 'Sky', tone: 'sky', vton: true, description: 'A light linen blend made for sunlit afternoons.' },
  { id: 'janakpur-kurta', name: 'Janakpur Kurta', category: 'Ethnic Wear', price: 4999, colour: 'Marigold', tone: 'marigold', vton: true, description: 'Festive texture with a clean, modern line.' },
  { id: 'langtang-hoodie', name: 'Langtang Fleece Hoodie', category: 'Jackets', price: 4299, colour: 'Forest', tone: 'forest', vton: true, description: 'Soft brushed fleece for Kathmandu mornings.' },
  { id: 'bagmati-chinos', name: 'Bagmati Chinos', category: 'Trousers', price: 3599, colour: 'Stone', tone: 'stone', vton: true, description: 'Tapered stretch chinos with a neat finish.' },
  { id: 'thamel-jacket', name: 'Thamel Denim Jacket', category: 'Jackets', price: 5499, colour: 'Indigo', tone: 'indigo', vton: false, description: 'Classic denim, cut for effortless layering.' }
];

export const categories = ['All', 'T-Shirts', 'Casual Shirts', 'Ethnic Wear', 'Jackets', 'Trousers'];
