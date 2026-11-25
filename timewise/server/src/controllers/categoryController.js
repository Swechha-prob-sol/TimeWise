import * as categoryModel from '../models/categoryModel.js';
import { notFound } from '../utils/httpError.js';

export const list = async (req, res) => res.json({ categories: await categoryModel.list(req.user.id) });

export const create = async (req, res) =>
  res.status(201).json({ category: await categoryModel.create(req.user.id, req.body) });

export async function update(req, res) {
  const category = await categoryModel.update(req.user.id, Number(req.params.id), req.body);
  if (!category) throw notFound('Category');
  res.json({ category });
}

export async function remove(req, res) {
  if (!(await categoryModel.remove(req.user.id, Number(req.params.id)))) {
    throw notFound('Custom category (default categories cannot be deleted)');
  }
  res.json({ ok: true });
}
