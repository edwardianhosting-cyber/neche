import 'dotenv/config';
import { pool } from '../src/config/db.js';

const images = {
  noodles: 'https://images.unsplash.com/photo-1585032226651-759b368d7246?auto=format&fit=crop&w=900&q=85',
  shawarma: 'https://images.unsplash.com/photo-1529006557810-274b9b2fc783?auto=format&fit=crop&w=900&q=85',
  chickenAndChips: 'https://images.unsplash.com/photo-1576107232684-1279f390859f?auto=format&fit=crop&w=900&q=85',
  burger: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=900&q=85',
  pasta: 'https://images.unsplash.com/photo-1473093295043-cdd812d0e601?auto=format&fit=crop&w=900&q=85',
  specialDish: 'https://images.unsplash.com/photo-1604329760661-e71dc83f8f26?auto=format&fit=crop&w=900&q=85',
  breadAndEgg: 'https://images.unsplash.com/photo-1525351484163-7529414344d8?auto=format&fit=crop&w=900&q=85',
  sides: 'https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=900&q=85',
};

const menu = [
  ['2 Noodles', 'Noodles', 1200, '2 noodles with takeaway packaging.', images.noodles],
  ['2 Noodles & 1 Fried Egg', 'Noodles', 1700, '2 noodles with 1 fried egg and takeaway packaging.', images.noodles],
  ['2 Noodles & 2 Fried Eggs', 'Noodles', 2000, '2 noodles with 2 fried eggs and takeaway packaging.', images.noodles],
  ['3 Noodles & 2 Fried Eggs', 'Noodles', 2600, '3 noodles with 2 fried eggs and takeaway packaging.', images.noodles],
  ['3 Noodles & 3 Fried Eggs', 'Noodles', 3000, '3 noodles with 3 fried eggs and takeaway packaging.', images.noodles],
  ['2 Noodles & Chicken', 'Noodles', 2900, '2 noodles with chicken and takeaway packaging.', images.noodles],
  ['2 Noodles & Sausage', 'Noodles', 1600, '2 noodles with sausage and takeaway packaging.', images.noodles],
  ['3 Noodles + Sausage + Chicken + 2 Eggs + Plantain', 'Noodles', 5000, '3 noodles with sausage, chicken, 2 eggs, plantain and takeaway packaging.', images.noodles],
  ['Mini Shawarma with 1 Sausage', 'Shawarma', 2000, 'Mini shawarma with 1 sausage.', images.shawarma],
  ['Single Sausage Chicken Shawarma', 'Shawarma', 3000, 'Chicken shawarma with a single sausage.', images.shawarma],
  ['Double Sausage Chicken Shawarma', 'Shawarma', 3500, 'Chicken shawarma with 2 sausages.', images.shawarma],
  ['Mega Chicken Shawarma with 2 Sausages', 'Shawarma', 4000, 'Mega chicken shawarma with 2 sausages.', images.shawarma],
  ['Double Sausage Beef Shawarma', 'Shawarma', 3500, 'Beef shawarma with 2 sausages.', images.shawarma],
  ['Mega Beef Shawarma with 2 Sausages', 'Shawarma', 4000, 'Mega beef shawarma with 2 sausages.', images.shawarma],
  ['Mega Beef Shawarma Without Sausage', 'Shawarma', 3500, 'Mega beef shawarma without sausage.', images.shawarma],
  ['Chicken & Beef Combo with 2 Sausages', 'Shawarma', 4500, 'Chicken and beef combo with 2 sausages.', images.shawarma],
  ['Chicken & Beef Combo Without Sausage', 'Shawarma', 4000, 'Chicken and beef combo without sausage.', images.shawarma],
  ['Chicken Sandwiches', 'Shawarma', 2500, 'Chicken sandwiches.', images.shawarma],
  ['Chicken Sandwiches with Sausage', 'Shawarma', 2800, 'Chicken sandwiches with sausage.', images.shawarma],
  ['Mini Chicken & Chips (Sweet Potatoes)', 'Chicken and Chips', 2500, 'Mini chicken with sweet potato chips.', images.chickenAndChips],
  ['Mega Chicken & Chips (Sweet Potatoes)', 'Chicken and Chips', 4500, 'Mega chicken with sweet potato chips.', images.chickenAndChips],
  ['Mini Chicken & Chips (Irish)', 'Chicken and Chips', 3500, 'Mini chicken with Irish potato chips.', images.chickenAndChips],
  ['Mega Chicken & Chips (Irish)', 'Chicken and Chips', 5500, 'Mega chicken with Irish potato chips.', images.chickenAndChips],
  ['Chicken Burger (No Cheese)', 'Burger', 4000, 'Chicken burger without cheese.', images.burger],
  ['Chicken Burger (With Cheese)', 'Burger', 4500, 'Chicken burger with cheese.', images.burger],
  ['A Portion of Stir-Fry Pasta', 'Pasta', 700, 'A portion of stir-fry pasta with takeaway packaging.', images.pasta],
  ['Pasta & Egg (2 Portions of Pasta & 1 Fried Egg)', 'Pasta', 1800, '2 portions of pasta with 1 fried egg and takeaway packaging.', images.pasta],
  ['Chicken Supreme Pasta (2 Portions of Pasta + 1 Chicken + Plantain + Sausage)', 'Pasta', 4000, '2 portions of pasta with chicken, plantain and sausage and takeaway packaging.', images.pasta],
  ['Signature Premium Pasta (3 Portions of Pasta + Shredded Beef & Chicken + 1 Fried Egg + 1 Big Grilled Chicken + Plantain + Sausage)', 'Pasta', 8000, 'Premium pasta with shredded beef and chicken, fried egg, big grilled chicken, plantain and sausage with takeaway packaging.', images.pasta],
  ['Plantain with Eggs (2 Scrambled Eggs)', 'Special Dish', 2500, 'Plantain with 2 portions of scrambled egg and takeaway packaging.', images.specialDish],
  ['Boiled Yam and Egg (A portion of yam with two portions of scrambled egg)', 'Special Dish', 2500, 'A portion of yam with 2 portions of scrambled egg and takeaway packaging.', images.specialDish],
  ['Mega Boiled Yam and Egg (Three portions of yam with three portions of scrambled egg)', 'Special Dish', 4000, '3 portions of yam with 3 portions of scrambled egg and takeaway packaging.', images.specialDish],
  ['Bread and Egg (Small)', 'Bread and Egg', 1200, 'Small bread and egg portion.', images.breadAndEgg],
  ['Bread and Egg (Big)', 'Bread and Egg', 2000, 'Big bread and egg portion.', images.breadAndEgg],
  ['Small Chicken', 'Sides', 1700, 'A small portion of chicken.', images.sides],
  ['Big Chicken', 'Sides', 3000, 'A big portion of chicken.', images.sides],
  ['Fried Egg', 'Sides', 500, 'A fried egg.', images.sides],
  ['Boiled Egg', 'Sides', 400, 'A boiled egg.', images.sides],
  ['Sausage', 'Sides', 400, 'A portion of sausage.', images.sides],
  ['Fried Plantain', 'Sides', 500, 'A portion of fried plantain.', images.sides],
  ['Chips & Ketchup (Irish)', 'Sides', 2500, 'Irish potato chips with ketchup.', images.chickenAndChips],
  ['Chips & Ketchup (Sweet)', 'Sides', 1500, 'Sweet potato chips with ketchup.', images.chickenAndChips],
  ['Water', 'Drinks', 200, 'Bottled drinking water.', 'https://images.unsplash.com/photo-1548839140-29a749e1cf4d?auto=format&fit=crop&w=900&q=85'],
  ['Coke', 'Drinks', 500, 'Chilled Coca-Cola.', 'https://images.unsplash.com/photo-1629203849820-fdd70d49c38e?auto=format&fit=crop&w=900&q=85'],
  ['Sprite', 'Drinks', 500, 'Chilled Sprite.', 'https://images.unsplash.com/photo-1625772299848-391b6a87d7b3?auto=format&fit=crop&w=900&q=85'],
  ['Fanta Orange', 'Drinks', 500, 'Chilled Fanta Orange.', 'https://images.unsplash.com/photo-1625772299848-391b6a87d7b3?auto=format&fit=crop&w=900&q=85'],
  ['American Cola', 'Drinks', 500, 'Chilled American Cola.', 'https://images.unsplash.com/photo-1629203849820-fdd70d49c38e?auto=format&fit=crop&w=900&q=85'],
  ['Bigi Cola', 'Drinks', 500, 'Chilled Bigi Cola.', 'https://images.unsplash.com/photo-1629203849820-fdd70d49c38e?auto=format&fit=crop&w=900&q=85'],
  ['Nutri Milk', 'Drinks', 700, 'Nutri Milk drink.', 'https://images.unsplash.com/photo-1550583724-b2692b85b150?auto=format&fit=crop&w=900&q=85'],
  ['Nutri Choco', 'Drinks', 1100, 'Nutri Choco drink.', 'https://images.unsplash.com/photo-1542990253-0d0f5be5f0ed?auto=format&fit=crop&w=900&q=85'],
  ['Dudu Yoghurt', 'Drinks', 900, 'Dudu yoghurt.', 'https://images.unsplash.com/photo-1571212515416-fca77afa5d5b?auto=format&fit=crop&w=900&q=85'],
  ['Viju Yoghurt', 'Drinks', 900, 'Viju yoghurt.', 'https://images.unsplash.com/photo-1571212515416-fca77afa5d5b?auto=format&fit=crop&w=900&q=85'],
  ['Viju Baked Yoghurt', 'Drinks', 1100, 'Viju baked yoghurt.', 'https://images.unsplash.com/photo-1571212515416-fca77afa5d5b?auto=format&fit=crop&w=900&q=85'],
  ['Viju Milk', 'Drinks', 700, 'Viju milk drink.', 'https://images.unsplash.com/photo-1550583724-b2692b85b150?auto=format&fit=crop&w=900&q=85'],
  ['Viju Choco', 'Drinks', 1100, 'Viju chocolate milk drink.', 'https://images.unsplash.com/photo-1542990253-0d0f5be5f0ed?auto=format&fit=crop&w=900&q=85'],
  ['Sosa (Small)', 'Drinks', 500, 'Small Sosa drink.', 'https://images.unsplash.com/photo-1544145945-f90425340c7e?auto=format&fit=crop&w=900&q=85'],
  ['Sosa (Big)', 'Drinks', 1300, 'Big Sosa drink.', 'https://images.unsplash.com/photo-1544145945-f90425340c7e?auto=format&fit=crop&w=900&q=85'],
  ['Viju Wheat', 'Drinks', 1300, 'Viju Wheat drink.', 'https://images.unsplash.com/photo-1550583724-b2692b85b150?auto=format&fit=crop&w=900&q=85'],
  ['Nutri Yoghurt', 'Drinks', 900, 'Nutri yoghurt.', 'https://images.unsplash.com/photo-1571212515416-fca77afa5d5b?auto=format&fit=crop&w=900&q=85'],
  ['Hollandia Yoghurt (Medium)', 'Drinks', 900, 'Medium Hollandia yoghurt.', 'https://images.unsplash.com/photo-1571212515416-fca77afa5d5b?auto=format&fit=crop&w=900&q=85'],
  ['Hollandia Yoghurt (Big)', 'Drinks', 2200, 'Big Hollandia yoghurt.', 'https://images.unsplash.com/photo-1571212515416-fca77afa5d5b?auto=format&fit=crop&w=900&q=85'],
  ['Chivita (All Flavours)', 'Drinks', 2200, 'Chivita fruit drink, available in all flavours.', 'https://images.unsplash.com/photo-1600271886742-f049cd451bba?auto=format&fit=crop&w=900&q=85'],
  ['Pulpy Orange (Small)', 'Drinks', 600, 'Small Pulpy Orange drink.', 'https://images.unsplash.com/photo-1600271886742-f049cd451bba?auto=format&fit=crop&w=900&q=85'],
  ['Pulpy Orange (Big)', 'Drinks', 1500, 'Big Pulpy Orange drink.', 'https://images.unsplash.com/photo-1600271886742-f049cd451bba?auto=format&fit=crop&w=900&q=85'],
  ['FreshYo', 'Drinks', 800, 'FreshYo yoghurt drink.', 'https://images.unsplash.com/photo-1571212515416-fca77afa5d5b?auto=format&fit=crop&w=900&q=85'],
];

async function main() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const names = [];
    for (const [name, category, price, description, imageUrl] of menu) {
      names.push(name);
      const updated = await client.query(
        `UPDATE menu_items
         SET category=$2, price=$3, description=$4, image_url=$5,
             available=TRUE, updated_at=NOW()
         WHERE LOWER(TRIM(name))=LOWER(TRIM($1))`,
        [name, category, price, description, imageUrl]
      );
      if (!updated.rowCount) {
        await client.query(
          'INSERT INTO menu_items(name,category,price,description,image_url,available) VALUES($1,$2,$3,$4,$5,TRUE)',
          [name, category, price, description, imageUrl]
        );
      }
    }
    const retired = await client.query(
      `UPDATE menu_items SET available=FALSE, updated_at=NOW()
       WHERE NOT (LOWER(TRIM(name)) = ANY($1::text[]))`,
      [names.map((name) => name.toLowerCase())]
    );
    await client.query('COMMIT');
    console.log(`Imported ${menu.length} live menu items.`);
    console.log(`Retired ${retired.rowCount} old menu items without deleting order history.`);
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch((error) => {
  console.error('Menu import failed:', error.message);
  process.exit(1);
});
