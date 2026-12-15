using LinqToDB.Mapping;

namespace Infrastructure.Entities;

[Table("holiday_ledger_entries", Schema = "dbo")]
public sealed class HolidayLedgerEntry
{
    [PrimaryKey, Column("id")]
    public Guid Id { get; set; }

    [Column("account_id")]
    public Guid AccountId { get; set; }

    [Column("effective_date")]
    public DateOnly EffectiveDate { get; set; }

    [Column("entry_type")]
    public string EntryType { get; set; } = string.Empty;

    [Column("hours")]
    public decimal Hours { get; set; }

    [Column("rule_id")]
    public Guid RuleId { get; set; }

    [Column("schedule_id")]
    public Guid ScheduleId { get; set; }

    [Column("created_at_utc")]
    public DateTime CreatedAtUtc { get; set; }
}
