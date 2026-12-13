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
        $products = Product::with(['category', 'user'])->latest()->get()->map(function ($product) {
            return [
                'id' => $product->id,
                'user_id' => $product->user_id,
                'seller' => $product->user ? $product->user->name : 'ShopSphere',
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

    // Create product (Admin or logged-in Customer selling an item)
    public function store(Request $request): JsonResponse
    {
        $user = $request->user();

        $data = $request->validate([
            'name' => 'required|string|max:255',
            'category' => 'required|string|exists:categories,name',
            'price' => 'required|numeric|min:0',
            'old_price' => 'nullable|numeric|min:0',
            'image_file' => 'nullable|image|mimes:jpg,jpeg,png,webp|max:4096',
            'image_url' => 'nullable|url|max:500',
            'tag' => 'nullable|string|max:50',
            'stock' => 'required|integer|min:1',
        ]);

        if ($request->hasFile('image_file')) {
            $path = $request->file('image_file')->store('products', 'public');
            $finalImageUrl = asset('storage/' . $path);
        } elseif (!empty($data['image_url'])) {
            $finalImageUrl = $data['image_url'];
        } else {
            return response()->json(['message' => 'Please upload an image or provide an image URL.'], 422);
        }

        $category = Category::where('name', $data['category'])->firstOrFail();

        $product = Product::create([
            'category_id' => $category->id,
            'user_id' => $user->role === 'admin' ? null : $user->id,
            'name' => $data['name'],
            'price' => $data['price'],
            'old_price' => $data['old_price'] ?? null,
            'image_url' => $finalImageUrl,
            'tag' => $data['tag'] ?: ($user->role === 'admin' ? 'New' : 'Community'),
            'stock' => $data['stock'],
        ]);

        return response()->json([
            'message' => 'Product published successfully!',
            'product' => $product,
        ], 201);
    }

    // Update an existing product (Admin only)
    public function update(Request $request, Product $product): JsonResponse
    {
        $user = $request->user();
        if ($user->role !== 'admin' && $product->user_id !== $user->id) {
            abort(403, 'Unauthorized.');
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
        $user = $request->user();
        if ($user->role !== 'admin' && $product->user_id !== $user->id) {
            abort(403, 'Unauthorized.');
        }

        $product->delete();

        return response()->json([
            'message' => 'Product deleted successfully!',
        ]);
    }
}
