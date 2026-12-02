<?php

namespace App\Http\Controllers;

use App\Models\Order;
use App\Models\Product;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class OrderController extends Controller
{
    // Get all orders for the logged-in user
    public function index(Request $request): JsonResponse
    {
        $orders = Order::with('items.product')
            ->where('user_id', $request->user()->id)
            ->latest()
            ->get();

        return response()->json($orders);
    }

    // Create a new order from checkout
    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'shipping_address' => 'required|string|max:255',
            'items' => 'required|array|min:1',
            'items.*.product_id' => 'required|exists:products,id',
            'items.*.quantity' => 'required|integer|min:1',
        ]);

        $user = $request->user();

        return DB::transaction(function () use ($data, $user) {
            $totalAmount = 0;
            $preparedItems = [];

            foreach ($data['items'] as $item) {
                $product = Product::lockForUpdate()->findOrFail($item['product_id']);

                if ($product->stock < $item['quantity']) {
                    abort(422, "Not enough stock for {$product->name}.");
                }

                $totalAmount += $product->price * $item['quantity'];

                $preparedItems[] = [
                    'product' => $product,
                    'quantity' => $item['quantity'],
                    'unit_price' => $product->price,
                ];
            }

            $order = Order::create([
                'user_id' => $user->id,
                'customer_name' => $user->name,
                'customer_email' => $user->email,
                'shipping_address' => $data['shipping_address'],
                'total_amount' => $totalAmount,
                'status' => 'confirmed',
            ]);

            foreach ($preparedItems as $entry) {
                $order->items()->create([
                    'product_id' => $entry['product']->id,
                    'quantity' => $entry['quantity'],
                    'unit_price' => $entry['unit_price'],
                ]);

                $entry['product']->decrement('stock', $entry['quantity']);
            }

            return response()->json([
                'message' => 'Order placed successfully!',
                'order' => $order->load('items.product'),
            ], 201);
        });
    }
}
