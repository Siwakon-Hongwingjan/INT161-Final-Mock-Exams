import { prisma } from "../configs/prisma-client.js";
import { AppError } from "../middlewares/error-handler.js";

const toDb = (r) => r?.replace("-", "_");
const fromDb = (r) => r?.replace("_", "-");

const summarySelect = {
  id: true,
  title: true,
  release_year: true,
  rating: true,
  genres: { select: { name: true } },
};

const toSummary = ({ id, title, release_year, rating, genres }) => ({
  id: id,
  title: title,
  releaseYear: release_year,
  rating: Number(rating),
  genre: genres.name,
});

const detailSelect = {
  id: true,
  title: true,
  release_year: true,
  duration_min: true,
  rating: true,
  age_rating: true,
  genres: { select: { id: true, name: true } },
};

const toDetail = ({
  id,
  title,
  release_year,
  rating,
  duration_min,
  age_rating,
  genres,
}) => ({
  id: id,
  title: title,
  releaseYear: release_year,
  rating: Number(rating),
  durationMin: Number(duration_min),
  ageRating: fromDb(age_rating),
  genre: { id: genres.id, name: genres.name },
});

export async function getObject(id) {
  const row = await prisma.movies.findUnique({
    where: { id },
    select: detailSelect,
  });
  if (!row) throw new AppError(404, `Movie with id '${id}' was not found`);
  return toDetail(row);
}

export async function getAllObjects({
  page,
  limit,
  genreId,
  minYear,
  maxYear,
  ageRating,
  sortBy,
  order,
}) {
  const where = {};
  const sortField = sortBy === "releaseYear" ? "release_year" : sortBy;
  if (genreId !== undefined) where.genre_id = genreId;
  if (minYear !== undefined || maxYear !== undefined)
    where.release_year = { gte: minYear, lte: maxYear };
  if (ageRating) where.age_rating = { in: ageRating.map(toDb) };

  const [rows, total] = await prisma.$transaction([
    prisma.movies.findMany({
      where,
      select: summarySelect,
      orderBy: [{ [sortField]: order }, { id: "asc" }],
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.movies.count({ where }),
  ]);
  return [rows.map(toSummary), total];
}

export async function getByGenre(genre_id, { page, limit }) {
  await assertGenre(genre_id);
  const where = { genre_id };
  const [rows, total] = await prisma.$transaction([
    prisma.movies.findMany({
      where,
      select: summarySelect,
      orderBy: { id: "asc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.movies.count({ where }),
  ]);

  return [rows.map(toSummary), total];
}

export async function updateObject(id, data) {
  const current = await getObject(id);
  await assertGenre(data.genreId);
  await assertNotDuplicate(
    data.title ?? current.title,
    data.releaseYear ?? current.releaseYear,
    id,
  );
  const { genreId, releaseYear, durationMin, ageRating, ...rest } = data;

  return toDetail(
    await prisma.movies.update({
      where: { id },
      data: {
        ...rest,
        genre_id: genreId,
        release_year: releaseYear,
        duration_min: durationMin,
        age_rating: ageRating && toDb(ageRating),
      },
      select: detailSelect,
    }),
  );
}

export async function removeObject(id) {
  await getObject(id);
  await prisma.movies.delete({ where: { id } });
}

export async function create(data) {
  await assertGenre(data.genreId);
  await assertNotDuplicate(data.title, data.releaseYear);

  const { genreId, releaseYear, durationMin, ageRating, ...rest } = data;
  const movie = await prisma.movies.create({
    data: {
      ...rest,
      genre_id: genreId,
      release_year: releaseYear,
      duration_min: durationMin,
      age_rating: ageRating && toDb(ageRating),
    },
    select: detailSelect,
  });
  return toDetail(movie);
}

async function assertGenre(genreId) {
  if (
    genreId !== undefined &&
    !(await prisma.genres.findUnique({ where: { id: genreId } }))
  )
    throw new AppError(404, `Genre with id '${genreId}' was not found`);
}

async function assertNotDuplicate(title, releaseYear, exceptId) {
  const dup = await prisma.movies.findFirst({
    where: {
      title,
      release_year: releaseYear,
      ...(exceptId && { NOT: { id: exceptId } }),
    },
  });
  if (dup)
    throw new AppError(
      409,
      `Movie '${dup.title}' (${releaseYear}) already exists`,
      "DUPLICATE_RESOURCE",
    );
}
