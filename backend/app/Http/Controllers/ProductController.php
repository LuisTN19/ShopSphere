<?php

namespace App\Http\Controllers;

use App\Models\Category;
use App\Models\Product;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ProductController extends Controller
{
    // List all products
    public function index(): JsonResponse
    {
        $products = Product::with('category')->latest()->get()->map(function ($product) {
            return [
                'id' => $product->id,
                'name' => $product->name,
                'category' => $product->category->name,
                'price' => (float) $product->price,
                'old' => $product->old_price ? (float) $product->old_price : null,
                'img' => $product->image_url,
                'tag' => $product->tag,
                'stock' => $product->stock,
            ];
        });

        return response()->json($products);
    }

    // Create a new product (Admin only)
    public function store(Request $request): JsonResponse
    {
        if ($request->user()->role !== 'admin') {
            abort(403, 'Unauthorized. Admin access only.');
        }

        $data = $request->validate([
            'name' => 'required|string|max:255',
            'category' => 'required|string|exists:categories,name',
            'price' => 'required|numeric|min:0',
            'old_price' => 'nullable|numeric|min:0',
            'image_url' => 'required|url|max:500',
            'tag' => 'nullable|string|max:50',
            'stock' => 'required|integer|min:0',
        ]);

        $category = Category::where('name', $data['category'])->firstOrFail();

        $product = Product::create([
            'category_id' => $category->id,
            'name' => $data['name'],
            'price' => $data['price'],
            'old_price' => $data['old_price'] ?? null,
            'image_url' => $data['image_url'],
            'tag' => $data['tag'] ?: 'New',
            'stock' => $data['stock'],
        ]);

        return response()->json([
            'message' => 'Product created successfully!',
            'product' => $product,
        ], 201);
    }

    // Update an existing product (Admin only)
    public function update(Request $request, Product $product): JsonResponse
    {
        if ($request->user()->role !== 'admin') {
            abort(403, 'Unauthorized. Admin access only.');
        }

        $data = $request->validate([
            'name' => 'sometimes|required|string|max:255',
            'category' => 'sometimes|required|string|exists:categories,name',
            'price' => 'sometimes|required|numeric|min:0',
            'old_price' => 'nullable|numeric|min:0',
            'image_url' => 'sometimes|required|url|max:500',
            'tag' => 'nullable|string|max:50',
            'stock' => 'sometimes|required|integer|min:0',
        ]);

        if (isset($data['category'])) {
            $category = Category::where('name', $data['category'])->firstOrFail();
            $data['category_id'] = $category->id;
            unset($data['category']);
        }

        $product->update($data);

        return response()->json([
            'message' => 'Product updated successfully!',
            'product' => $product,
        ]);
    }

    // Delete a product (Admin only)
    public function destroy(Request $request, Product $product): JsonResponse
    {
        if ($request->user()->role !== 'admin') {
            abort(403, 'Unauthorized. Admin access only.');
        }

        $product->delete();

        return response()->json([
            'message' => 'Product deleted successfully!',
        ]);
    }
}
