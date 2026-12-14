import { categories, normalizeProductCategory } from "@/lib/categories";
import { syncCategories } from "@/lib/categoryServer";
import { createSupabasePublicClient } from "@/lib/supabase/server";
import { mapProduct } from "@/lib/supabase/records";
import { loadPositions, sortByPosition } from "@/lib/productOrder";
import { attachImageFramings, loadImageFramings } from "@/lib/productFraming";
import { siteUrl } from "@/lib/seo";

export const CATALOG_PRODUCTS_PER_PAGE = 4;

export const catalogContact = {
  address: "Jerónimo Carrión Oe1-10 y Av. 10 de Agosto, Quito - Ecuador",
  phones: "(02) 2548-701 · (02) 2902-384 · 098 461 7873",
  email: "info@compelecuador.com",
  web: "www.compelecuador.com",
};

export const formatCatalogDate = (value) =>
  new Date(value).toLocaleDateString("es-EC", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "America/Guayaquil",
  });

export function highlightSpecs(sections = [], limit = 8) {
  const lines = [];
  for (const section of sections || []) {
    for (const row of section.rows || []) {
      if (!row.label || (row.label === "Característica" && row.value === "Especificación")) continue;
      lines.push(row.value ? `${row.label}: ${row.value}` : row.label);
    }
    for (const item of section.items || []) lines.push(item);
  }
  return lines.slice(0, limit);
}

function toCatalogProduct(product, group) {
  const normalized = normalizeProductCategory(product.category, product.subcategory);
  const subcategory = group.subcategories.find((item) => item.slug === normalized.subcategory);
  return {
    id: product._id,
    name: product.name,
    description: product.description || "",
    subcategory: subcategory?.name || "",
    subcategoryOrder: group.subcategories.findIndex((item) => item.slug === normalized.subcategory),
    image: product.image?.[0] || "",
    specs: highlightSpecs(product.specifications),
    url: `${siteUrl}/product/${product._id}`,
  };
}

export async function loadCatalogData() {
  const supabase = createSupabasePublicClient();
  await syncCategories(supabase);

  const { data, error } = await supabase.rpc("storefront_products");
  if (error) throw error;

  const positions = await loadPositions(supabase);
  const framings = await loadImageFramings(supabase);
  const products = sortByPosition(attachImageFramings(data.map(mapProduct), framings), positions);

  const groups = categories.map((category) => ({
    name: category.name,
    slug: category.slug,
    description: category.description || "",
    subcategories: category.subcategories.map((item) => ({
      slug: item.slug,
      name: item.label || item.name,
    })),
    products: [],
  }));

  for (const product of products) {
    const normalized = normalizeProductCategory(product.category, product.subcategory);
    const group = groups.find((item) => item.slug === normalized.category);
    if (!group) continue;
    group.products.push(toCatalogProduct(product, group));
  }

  const nonEmpty = groups
    .filter((group) => group.products.length)
    .map((group) => ({
      ...group,
      products: [...group.products].sort((a, b) => a.subcategoryOrder - b.subcategoryOrder),
    }));

  return {
    generatedAt: new Date().toISOString(),
    total: nonEmpty.reduce((sum, group) => sum + group.products.length, 0),
    categories: nonEmpty,
  };
}

export function buildCatalogPages(catalog, perPage = CATALOG_PRODUCTS_PER_PAGE) {
  const pages = [{ type: "cover" }, { type: "index" }];

  for (const group of catalog.categories) {
    group.startPage = pages.length + 1;
    pages.push({ type: "category", category: group });
    for (let index = 0; index < group.products.length; index += perPage) {
      pages.push({
        type: "products",
        category: group,
        products: group.products.slice(index, index + perPage),
      });
    }
  }

  pages.push({ type: "back" });
  pages.forEach((page, index) => {
    page.number = index + 1;
  });
  for (const group of catalog.categories) {
    const last = pages.filter((page) => page.category?.slug === group.slug).at(-1);
    group.endPage = last.number;
  }
  return pages;
}
