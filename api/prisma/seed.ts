import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  const hash = (p: string) => bcrypt.hash(p, 10);
  await prisma.staff.upsert({
    where: { username: 'admin' },
    update: {},
    create: { name: 'ผู้ดูแลระบบ', username: 'admin', passwordHash: await hash('admin1234'), role: 'ADMIN' },
  });
  await prisma.staff.upsert({
    where: { username: 'staff' },
    update: {},
    create: { name: 'พนักงานหน้าร้าน', username: 'staff', passwordHash: await hash('staff1234'), role: 'STAFF' },
  });

  const categories = ['ชุด set', 'สายเดี่ยว', 'แขนยาว', 'กางเกงยีนส์', 'กระโปรง'];
  const cat: Record<string, number> = {};
  for (const [i, name] of categories.entries()) {
    const c = await prisma.category.upsert({ where: { name }, update: {}, create: { name, sortOrder: i } });
    cat[name] = c.id;
  }

  const dresses = [
    { code: 'SET-001', name: 'ชุดเซ็ตลูกไม้ขาว', categoryId: cat['ชุด set'], size: 'M', color: 'ขาว', price1Day: 350, price2Days: 600, price3Days: 800, deposit: 500 },
    { code: 'SET-002', name: 'ชุดเซ็ตผ้าซาตินชมพู', categoryId: cat['ชุด set'], size: 'S', color: 'ชมพู', price1Day: 400, price2Days: 700, price3Days: 900, deposit: 500 },
    { code: 'STR-001', name: 'เดรสสายเดี่ยวดำ', categoryId: cat['สายเดี่ยว'], size: 'S', color: 'ดำ', price1Day: 300, price2Days: 500, price3Days: 650, deposit: 300 },
    { code: 'LS-001', name: 'เดรสแขนยาวผ้าชีฟอง', categoryId: cat['แขนยาว'], size: 'L', color: 'ครีม', price1Day: 450, price2Days: 800, price3Days: 1000, deposit: 500 },
    { code: 'JN-001', name: 'กางเกงยีนส์ขาม้า', categoryId: cat['กางเกงยีนส์'], size: '28', color: 'ฟ้า', price1Day: 150, price2Days: 250, price3Days: 330, deposit: 200 },
    { code: 'SK-001', name: 'กระโปรงพลีทยาว', categoryId: cat['กระโปรง'], size: 'M', color: 'เขียว', price1Day: 200, price2Days: 350, price3Days: 450, deposit: 200 },
  ];
  for (const d of dresses) await prisma.dress.upsert({ where: { code: d.code }, update: {}, create: d });
  console.log('Seed done. login: admin / admin1234  หรือ  staff / staff1234');
}

main().finally(() => prisma.$disconnect());
