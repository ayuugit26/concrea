<section class="section catalog" id="catalog" style="padding-top:0">
    <div class="wrap">
        <p class="eyebrow">All Pieces</p>
        <h2>Browse the Full Collection</h2>

        <div class="catalog-bar">
            <div class="chips" role="group" aria-label="Filter pieces by category">
                <button type="button" class="chip is-active" data-filter="all" aria-pressed="true">All <sup>{{ $products->count() }}</sup></button>
                @foreach($categories->reject(fn ($c) => $c->is_dark) as $c)
                    <button type="button" class="chip" data-filter="{{ $c->slug }}" aria-pressed="false"
                            data-track="catalog_filter_click" data-label="{{ $c->name }}">{{ $c->name }} <sup>{{ $c->products_count }}</sup></button>
                @endforeach
            </div>
            <p class="catalog-count" id="catalog-count" role="status" aria-live="polite">{{ $products->count() }} {{ \Illuminate\Support\Str::plural('piece', $products->count()) }}</p>
        </div>

        <div class="grid-products catalog-grid" id="catalog-grid">
            @foreach($products as $p)
                @include('partials.product-card', ['p' => $p, 'i' => $loop->iteration, 'section' => 'catalog'])
            @endforeach
        </div>

        <p class="lead catalog-empty" id="catalog-empty" hidden>No pieces in this category yet. <a class="link" href="#enquiry">Tell us what you need</a>.</p>
    </div>
</section>