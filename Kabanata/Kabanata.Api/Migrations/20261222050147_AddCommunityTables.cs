using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

#pragma warning disable CA1814 // Prefer jagged arrays over multidimensional

namespace Kabanata.Api.Migrations
{
    /// <inheritdoc />
    public partial class AddCommunityTables : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "BlogPosts",
                columns: table => new
                {
                    Id = table.Column<string>(type: "TEXT", nullable: false),
                    Circle = table.Column<string>(type: "TEXT", nullable: false),
                    Author = table.Column<string>(type: "TEXT", nullable: false),
                    Category = table.Column<string>(type: "TEXT", nullable: false),
                    Title = table.Column<string>(type: "TEXT", nullable: false),
                    Body = table.Column<string>(type: "TEXT", nullable: false),
                    TaggedBook = table.Column<string>(type: "TEXT", nullable: false),
                    IsSpoiler = table.Column<bool>(type: "INTEGER", nullable: false),
                    Upvotes = table.Column<int>(type: "INTEGER", nullable: false),
                    CreatedAt = table.Column<DateTime>(type: "TEXT", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_BlogPosts", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "PinnedEvents",
                columns: table => new
                {
                    Id = table.Column<string>(type: "TEXT", nullable: false),
                    Title = table.Column<string>(type: "TEXT", nullable: false),
                    DateLabel = table.Column<string>(type: "TEXT", nullable: false),
                    Location = table.Column<string>(type: "TEXT", nullable: false),
                    Host = table.Column<string>(type: "TEXT", nullable: false),
                    Notes = table.Column<string>(type: "TEXT", nullable: false),
                    RsvpCount = table.Column<int>(type: "INTEGER", nullable: false),
                    CreatedAt = table.Column<DateTime>(type: "TEXT", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_PinnedEvents", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "BlogReplies",
                columns: table => new
                {
                    Id = table.Column<string>(type: "TEXT", nullable: false),
                    PostId = table.Column<string>(type: "TEXT", nullable: false),
                    Author = table.Column<string>(type: "TEXT", nullable: false),
                    Text = table.Column<string>(type: "TEXT", nullable: false),
                    CreatedAt = table.Column<DateTime>(type: "TEXT", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_BlogReplies", x => x.Id);
                    table.ForeignKey(
                        name: "FK_BlogReplies_BlogPosts_PostId",
                        column: x => x.PostId,
                        principalTable: "BlogPosts",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.InsertData(
                table: "BlogPosts",
                columns: new[] { "Id", "Author", "Body", "Category", "Circle", "CreatedAt", "IsSpoiler", "TaggedBook", "Title", "Upvotes" },
                values: new object[,]
                {
                    { "seed-ella-janus", "@juan_reads", "Anyone else notice how modern Pinoy urban fantasy blends Visayan and Tagalog folklore creatures in Metro Manila settings?\n\nBetween Ella Arcangel's mambabarang roots in Barangay Masikap and Janus Sílang's encounters with the Tiyanak ng Tábon and Bagobo lore, both series treat Philippine mythology not as museum relics, but as living forces woven into modern jeepney routes and city barangays.", "Discussion", "r/PinoyMythology", new DateTime(2026, 12, 21, 10, 0, 0, 0, DateTimeKind.Utc), true, "Ella Arcangel: Lupa at Dugo", "[SPOILER] Ella Arcangel & Janus Sílang Lore Connections", 34 },
                    { "seed-sept-wrapup", "@sinta_bookworm", "Just finished Atom Araullo's A View from the Ground and Bob Ong's Mama Susan. Drop your TBR lists below!", "Reading Wrap-Up", "r/MIBFBookClub", new DateTime(2026, 12, 21, 7, 0, 0, 0, DateTimeKind.Utc), false, "A View from the Ground", "September Reading Wrap-Up: Top Indie Komiks & Non-Fiction Hauls!", 29 }
                });

            migrationBuilder.InsertData(
                table: "BlogReplies",
                columns: new[] { "Id", "Author", "CreatedAt", "PostId", "Text" },
                values: new object[] { "rep-1", "@sinta_bookworm", new DateTime(2026, 12, 21, 9, 0, 0, 0, DateTimeKind.Utc), "seed-ella-janus", "Yes! Both Julius Villanueva and Edgar Calabia Samar make Metro Manila feel genuinely enchanted and eerie." });

            migrationBuilder.CreateIndex(
                name: "IX_BlogReplies_PostId",
                table: "BlogReplies",
                column: "PostId");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "BlogReplies");

            migrationBuilder.DropTable(
                name: "PinnedEvents");

            migrationBuilder.DropTable(
                name: "BlogPosts");
        }
    }
}
