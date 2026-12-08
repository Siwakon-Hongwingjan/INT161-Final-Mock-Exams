import { id } from "zod/v4/locales";
import { prisma } from "../configs/prisma-client.js";
import { AppError } from "../middlewares/error-handler.js";

const toSummary = ({ author, price, ...b }) => ({
  ...b,
  price: Number(price),
  author: author.name,
});

const toDetail = ({ price, ...b }) => ({ ...b, price: Number(price) });

const summarySelect = {
  id: true,
  isbn: true,
  title: true,
  price: true,
  author: { select: { name: true } },
};
const detailSelect = {
  id: true,
  isbn: true,
  title: true,
  price: true,
  publishedYear: true,
  stock: true,
  author: { select: { id: true, name: true, nationality: true } },
};
export async function getAll({ page, limit, authorId, q }) {
  const where = {
    ...(authorId && { authorId }),
    ...(q && { title: { contains: q } }),
  };
  const [data, totalItems] = await Promise.all([
    prisma.books.findMany({
      where,
      select: summarySelect,
      orderBy: { id: "asc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.books.count({ where }),
  ]);
  return [data.map(toSummary), totalItems];
}

export async function getOne(id) {
  const row = await prisma.books.findUnique({
    where: { id },
    select: detailSelect,
  });
  if (!row) throw new AppError(404, `Book with id '${id}' was not found`);
  return toDetail(row);
}

async function assertAuthor(authorId) {
  if (authorId === undefined) return;
  const author = await prisma.authors.findUnique({ where: { id: authorId } });
  if (!author)
    throw new AppError(404, `Author with id '${authorId}' was not found`);
}

export async function create(data) {
  await assertAuthor(data.authorId);
  return toDetail(await prisma.books.create({ data, select: detailSelect }));
}

export async function update(id, data) {
  await getOne(id);
  await assertAuthor(data.authorId);
  return toDetail(
    await prisma.books.update({ where: { id }, data, select: detailSelect }),
  );
}

export async function remove(id) {
  await getOne(id);
  await prisma.books.delete({ where: { id } });
}
