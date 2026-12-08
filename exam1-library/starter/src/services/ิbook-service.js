import { prisma } from "../configs/prisma-client.js";
import { AppError } from "../middlewares/error-handler.js";

const summarySelect = {
  id: true,
  isbn: true,
  title: true,
  price: true,
  authors: { select: { name: true } },
};

const detailSelect = {
  id: true,
  isbn: true,
  title: true,
  price: true,
  publishedYear: true,
  stock: true,
  authors: { select: { id: true, name: true, nationality: true } },
};

const toSummary = ({ authors, price, ...b }) => ({
  ...b,
  price: Number(price),
  author: authors.name,
});

const toDetail = ({
  id,
  isbn,
  title,
  price,
  publishedYear,
  stock,
  authors,
}) => ({
  id,
  isbn,
  title,
  price: Number(price),
  publishedYear: publishedYear,
  stock,
  author: authors,
});

export async function getObject(id) {
  const row = await prisma.books.findUnique({
    where: { id },
    select: detailSelect,
  });
  if (!row) throw new AppError(404, `Book with id '${id} was not found '`);
  return toDetail(row);
}

export async function getAllObjects({ page, limit, authorId, q }) {
  const where = {};
  if (authorId !== undefined) where.authorId = authorId;
  if (q !== undefined) where.title = { contains: q };
  const [rows, total] = await prisma.$transaction([
    prisma.books.findMany({
      select: summarySelect,
      where,
      orderBy: { id: "asc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.books.count({ where }),
  ]);

  return [rows.map(toSummary), total];
}

export async function updateObject(id, data) {
  await getObject(id);
  await assertAuthor(data.authorId);
  return toDetail(
    await prisma.books.update({
      where: { id: id },
      data,
      select: detailSelect,
    }),
  );
}

export async function removeObject(id) {
  await getObject(id);
  await prisma.books.delete({ where: { id } });
}

export async function createObject(data) {
  await assertAuthor(data.authorId);
  return toDetail(await prisma.books.create({ data, select: detailSelect }));
}

async function assertAuthor(authorId) {
  if (authorId === undefined) return;
  const author = await prisma.authors.findUnique({ where: { id: authorId } });
  if (!author)
    throw new AppError(404, `Author with id '${authorId} was not found'`);
}
