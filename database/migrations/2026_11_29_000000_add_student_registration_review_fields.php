<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table): void {
            if (! Schema::hasColumn('users', 'cor_document_path')) {
                $table->string('cor_document_path')->nullable();
            }
            if (! Schema::hasColumn('users', 'registration_reviewed_by')) {
                $table->foreignId('registration_reviewed_by')->nullable()->constrained('users')->nullOnDelete();
            }
            if (! Schema::hasColumn('users', 'registration_reviewed_at')) {
                $table->timestamp('registration_reviewed_at')->nullable();
            }
            if (! Schema::hasColumn('users', 'registration_rejection_reason')) {
                $table->text('registration_rejection_reason')->nullable();
            }
            if (! Schema::hasColumn('users', 'registration_review_notes')) {
                $table->text('registration_review_notes')->nullable();
            }
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table): void {
            if (Schema::hasColumn('users', 'registration_reviewed_by')) {
                $table->dropConstrainedForeignId('registration_reviewed_by');
            }
            foreach (['cor_document_path', 'registration_reviewed_at', 'registration_rejection_reason', 'registration_review_notes'] as $column) {
                if (Schema::hasColumn('users', $column)) {
                    $table->dropColumn($column);
                }
            }
        });
    }
};
